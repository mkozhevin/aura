const minute = 60_000;
const day = 1440 * minute;
const validDate = /^\d{4}-\d{2}-\d{2}$/;
const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function localClock(now, timezone) {
  const format = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
  const date = parts.year + "-" + parts.month + "-" + parts.day;
  const time = parts.hour + ":" + parts.minute;
  return { date, stamp: Date.parse(date + "T" + time + ":00Z") };
}

function boundedNumber(value, fallback, min, max) {
  const n = value === "" || value == null ? Number(fallback) : Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : Number(fallback);
}

function entries(value) {
  return Array.isArray(value) ? value : [];
}

export function dueReminders(payload, timezone, now) {
  if (!payload || payload.isDemo || payload.notifPrefs?.enabled === false) return [];
  let clock;
  try { clock = localClock(now, timezone); } catch { return []; }
  const prefs = payload.notifPrefs || {};
  const due = [];

  const defaultOffset = boundedNumber(prefs.defaultTaskOffsetMins, 15, -1, 1440);
  for (const task of entries(payload.tasks)) {
    if (!task || !task.id || task.completed || !validDate.test(task.date) || !validTime.test(task.time)) continue;
    const advance = boundedNumber(task.reminderOffsetMins, defaultOffset, -1, 1440);
    if (advance < 0) continue;
    const event = Date.parse(task.date + "T" + task.time + ":00Z");
    if (!Number.isFinite(event) || new Date(event).toISOString().slice(0, 10) !== task.date) continue;
    const trigger = event - advance * minute;
    if (clock.stamp >= trigger && clock.stamp < trigger + 20 * minute && clock.stamp <= event + 15 * minute) {
      due.push({ key: ["task", String(task.id).slice(0, 128), task.date, task.time, advance].join("_"), kind: "task" });
    }
  }

  const today = Date.parse(clock.date + "T00:00:00Z");
  const defaultLead = boundedNumber(prefs.subRemindDaysBefore, 1, -1, 31);
  for (const sub of entries(payload.subscriptions)) {
    if (!sub || !sub.id) continue;
    const advance = boundedNumber(sub.remindDaysBefore, defaultLead, -1, 31);
    if (advance < 0) continue;
    const date = new Date(today);
    const targetDay = boundedNumber(sub.nextDay, 1, 1, 31);
    for (let offset = 0; offset <= 1; offset++) {
      const current = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset + 1, 0));
      current.setUTCDate(Math.min(targetDay, current.getUTCDate()));
      const month = current.toISOString().slice(0, 7);
      if (entries(sub.paidMonths).includes(month) || current.getTime() < today) continue;
      const trigger = current.getTime() - advance * day + 9 * 60 * minute;
      if (clock.stamp >= trigger && clock.stamp < current.getTime() + day) {
        due.push({ key: ["sub", String(sub.id).slice(0, 128), month, current.getUTCDate(), advance].join("_"), kind: "sub" });
      }
      break;
    }
  }

  const habitTime = validTime.test(prefs.eveningHabitReminderTime) ? prefs.eveningHabitReminderTime : "21:00";
  if (prefs.eveningHabitReminderEnabled !== false &&
      clock.stamp >= Date.parse(clock.date + "T" + habitTime + ":00Z") &&
      entries(payload.habits).some(habit => habit && !entries(habit.history).includes(clock.date))) {
    due.push({ key: ["habits_evening", clock.date, habitTime].join("_"), kind: "habits_evening" });
  }

  const active = new Set();
  for (const habit of entries(payload.habits)) {
    for (const date of entries(habit?.history)) if (validDate.test(date)) active.add(date);
  }
  for (const task of entries(payload.tasks)) if (task?.completed && validDate.test(task.date)) active.add(task.date);
  for (const log of entries(payload.focusLogs)) if (Number(log?.minutes) > 0 && validDate.test(log.date)) active.add(log.date);
  for (const tx of entries(payload.transactions)) if (validDate.test(tx?.date)) active.add(tx.date);
  for (const [date, checkin] of Object.entries(payload.checkins || {})) {
    if (validDate.test(date) && (Number(checkin?.energy) > 0 || String(checkin?.note || "").trim())) active.add(date);
  }
  const frozen = new Set(entries(payload.streakMeta?.frozenDates));
  const dayAt = offset => new Date(today + offset * day).toISOString().slice(0, 10);
  const yesterday = dayAt(-1);
  const twoDaysAgo = dayAt(-2);
  if (!active.has(yesterday) && !frozen.has(yesterday) &&
      (active.has(twoDaysAgo) || frozen.has(twoDaysAgo)) && frozen.size < 2 + Math.floor(active.size / 7)) {
    frozen.add(yesterday);
  }
  let hasCurrentStreak = false;
  for (let offset = -1; offset > -1500; offset--) {
    const date = dayAt(offset);
    if (active.has(date)) { hasCurrentStreak = true; break; }
    if (!frozen.has(date)) break;
  }
  if (!active.has(clock.date)) {
    const eligible = [
      ["morning", prefs.morningKickoffEnabled, prefs.morningKickoffTime, "09:30", 150,
        hasCurrentStreak || entries(payload.tasks).some(task => task && !task.completed && task.date === clock.date) || entries(payload.habits).length > 0],
      ["midday", prefs.middayNudgeEnabled, prefs.middayNudgeTime, "15:00", 180, !frozen.has(clock.date)],
      ["streak_rescue", prefs.streakRescueEnabled, prefs.streakRescueTime, "22:45", 1440, hasCurrentStreak && !frozen.has(clock.date)],
    ];
    for (const [kind, enabled, configuredTime, fallback, windowMinutes, shouldSend] of eligible) {
      if (enabled === false || !shouldSend) continue;
      const time = validTime.test(configuredTime) ? configuredTime : fallback;
      const trigger = Date.parse(clock.date + "T" + time + ":00Z");
      if (clock.stamp >= trigger && clock.stamp < trigger + windowMinutes * minute) {
        due.push({ key: [kind, clock.date, time].join("_"), kind });
      }
    }
  }

  return due;
}

export function isPushEndpoint(value) {
  try {
    const url = new URL(value);
    const host = url.hostname;
    const allowed = host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" ||
      host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com");
    return allowed && url.protocol === "https:" && !url.port && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}
