/* Explicit changes travel with the record. A missing entry in a legacy snapshot carries no intent. */
const SYNC_MEMBER_LISTS = {
  tasks: ['subtasks', true],
  goals: ['milestones', true],
  habits: ['history', false],
  subscriptions: ['paidMonths', false]
};
const SYNC_RECORD_KEYS = new Set(['id', 'updatedAt', 'syncFields', 'syncMembers']);

function trackedFields(record, excluded) {
  return Object.keys(record).filter(key => key !== excluded && !SYNC_RECORD_KEYS.has(key)
    && key !== '__proto__' && key !== 'constructor' && key !== 'prototype');
}

function fieldStamp(record, key) {
  return Number(Object.hasOwn(record.syncFields || {}, key) && record.syncFields[key]) || 0;
}

function trackSyncFields(record, previous, now, excluded) {
  const inherited = trackedFields(previous.syncFields || {}, excluded);
  for (const key of inherited) {
    const stamp = fieldStamp(previous, key);
    if (stamp > fieldStamp(record, key)) (record.syncFields ||= Object.create(null))[key] = stamp;
  }
  const keys = new Set([...trackedFields(record, excluded), ...trackedFields(previous, excluded)]);
  for (const key of keys) {
    if (JSON.stringify(record[key]) !== JSON.stringify(previous[key])) {
      (record.syncFields ||= {})[key] = now;
    }
  }
}

function syncWins(leftStamp, rightStamp, leftValue, rightValue) {
  if (leftStamp !== rightStamp) return leftStamp > rightStamp;
  return String(JSON.stringify(leftValue) ?? '') >= String(JSON.stringify(rightValue) ?? '');
}

function mergeSyncFields(left, right, leftTime, rightTime, excluded) {
  const result = {};
  const stamps = {};
  const keys = new Set([
    ...trackedFields(left, excluded), ...trackedFields(right, excluded),
    ...trackedFields(left.syncFields || {}, excluded), ...trackedFields(right.syncFields || {}, excluded)
  ]);
  for (const key of keys) {
    const lStamp = fieldStamp(left, key);
    const rStamp = fieldStamp(right, key);
    const fromLeft = syncWins(lStamp || (rStamp ? 0 : leftTime), rStamp || (lStamp ? 0 : rightTime), left[key], right[key]);
    const record = fromLeft ? left : right;
    if (Object.hasOwn(record, key)) result[key] = record[key];
    if (lStamp || rStamp) stamps[key] = Math.max(lStamp, rStamp);
  }
  if (Object.keys(stamps).length) result.syncFields = stamps;
  return result;
}

function syncMembersByKey(record, key, objects) {
  const entries = Array.isArray(record[key]) ? record[key] : [];
  return new Map(entries.map(member => [objects ? member.id : member, member]));
}

function readMemberEvent(record, id) {
  const entry = Object.hasOwn(record.syncMembers || {}, id) && record.syncMembers[id];
  return Array.isArray(entry) && Number(entry[0]) > 0 && typeof entry[1] === 'boolean' ? entry : null;
}

function latestMemberEvent(left, right) {
  if (!left || !right) return left || right;
  const difference = Number(left[0]) - Number(right[0]);
  return difference > 0 || (difference === 0 && !left[1]) ? left : right;
}

function trackRecordSync(collection, record, previous, now) {
  const [key, objects] = SYNC_MEMBER_LISTS[collection] || [];
  if (collection === 'tasks') trackSyncFields(record, previous, now, key);
  if (!key) return;
  for (const id of Object.keys(previous.syncMembers || {})) {
    const event = latestMemberEvent(readMemberEvent(record, id), readMemberEvent(previous, id));
    if (event) (record.syncMembers ||= Object.create(null))[id] = event;
  }
  const before = syncMembersByKey(previous, key, objects);
  const after = syncMembersByKey(record, key, objects);
  for (const [id, member] of after) {
    if (objects) trackSyncFields(member, before.get(id) || {}, now);
    if (!before.has(id)) (record.syncMembers ||= Object.create(null))[id] = [now, true];
  }
  for (const id of before.keys()) {
    if (!after.has(id)) (record.syncMembers ||= Object.create(null))[id] = [now, false];
  }
}

function mergeSyncList(result, left, right, leftTime, rightTime, key, objects) {
  const leftItems = syncMembersByKey(left, key, objects);
  const rightItems = syncMembersByKey(right, key, objects);
  const leftFirst = syncWins(leftTime, rightTime, [...leftItems.keys()], [...rightItems.keys()]);
  const entries = leftFirst ? [leftItems, rightItems] : [rightItems, leftItems];
  const ids = new Set([...entries[0].keys(), ...entries[1].keys(),
    ...Object.keys(left.syncMembers || {}), ...Object.keys(right.syncMembers || {})]);
  const events = Object.create(null);
  result[key] = [];
  for (const id of ids) {
    const lEvent = readMemberEvent(left, id);
    const rEvent = readMemberEvent(right, id);
    // Removal wins a tie. A later explicit addition can restore the entry.
    const event = latestMemberEvent(lEvent, rEvent);
    if (event) events[id] = event;
    if (event?.[1] === false) continue;
    const lItem = leftItems.get(id);
    const rItem = rightItems.get(id);
    if (lItem === undefined && rItem === undefined) continue;
    if (!objects || !lItem || !rItem) {
      result[key].push(lItem ?? rItem);
      continue;
    }
    const member = { id, ...mergeSyncFields(lItem, rItem, leftTime, rightTime) };
    // A legacy copy has no reliable distinction between an unchecked item and a stale default.
    if (!fieldStamp(lItem, 'done') && !fieldStamp(rItem, 'done')) member.done = Boolean(lItem.done || rItem.done);
    result[key].push(member);
  }
  if (!objects) result[key].sort();
  if (Object.keys(events).length) result.syncMembers = events;
  else delete result.syncMembers;
}

function mergeTrackedRecord(collection, left, right, leftTime, rightTime) {
  const [key, objects] = SYNC_MEMBER_LISTS[collection];
  const result = collection === 'tasks'
    ? { id: left.id, ...mergeSyncFields(left, right, leftTime, rightTime, key) }
    : { ...(syncWins(leftTime, rightTime, left, right) ? left : right) };
  mergeSyncList(result, left, right, leftTime, rightTime, key, objects);
  if (collection === 'goals' && result.milestones.length) {
    result.progress = Math.round(100 * result.milestones.filter(item => item.done).length / result.milestones.length);
  }
  return result;
}

function reconcileSubscriptionExpenses(transactions, subscriptions) {
  const subscriptionById = new Map(subscriptions.map(sub => [sub.id, sub]));
  const payments = new Map();
  for (const tx of transactions) {
    if (!tx.subscriptionId || tx.type !== 'expense' || !/^\d{4}-\d{2}-\d{2}$/.test(tx.date)) continue;
    const month = tx.date.slice(0, 7);
    const key = JSON.stringify([tx.subscriptionId, month]);
    const subscription = subscriptionById.get(tx.subscriptionId);
    if (subscription && readMemberEvent(subscription, month)?.[1] === false) continue;
    const previous = payments.get(key);
    if (!previous || syncWins(Number(tx.updatedAt) || 0, Number(previous.updatedAt) || 0, tx.id, previous.id)) {
      payments.set(key, tx);
    }
    if (subscription && !subscription.paidMonths.includes(month)) subscription.paidMonths = [...subscription.paidMonths, month].sort();
  }
  return transactions.filter(tx => !tx.subscriptionId || tx.type !== 'expense' || !/^\d{4}-\d{2}-\d{2}$/.test(tx.date)
    || payments.get(JSON.stringify([tx.subscriptionId, tx.date.slice(0, 7)])) === tx);
}
