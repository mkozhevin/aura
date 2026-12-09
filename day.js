const DAILY_PRIORITY_LIMIT = 3;
const MAX_DAY_MINUTES = 1440;
const DAY_ENERGY_LEVELS = ['Низкая', 'Ниже обычной', 'Средняя', 'Высокая', 'Очень высокая'];

function getDaySchedule(value) {
  const validTime = time => typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
  if (!validTime(value?.start) || !validTime(value?.end) || value.start >= value.end) return null;
  return { label: String(value.label || '').trim().slice(0, 60) || 'Занято', start: value.start, end: value.end };
}

function getSchedulePresets() {
  const unique = new Map();
  Object.keys(state.checkins).sort().reverse().forEach(day => {
    const schedule = getDaySchedule(state.checkins[day]?.schedule);
    if (schedule) unique.set(JSON.stringify(schedule), schedule);
  });
  return [...unique.values()].slice(0, 4);
}

function renderScheduleForm(day) {
  const schedule = getDaySchedule(state.checkins[day]?.schedule);
  const presets = getSchedulePresets();
  return `
    <form class="day-plan-form" data-day="${day}" onsubmit="event.preventDefault(); saveDaySchedule(this)">
      <label class="schedule-field">Дата
        <input type="date" class="workspace-select" value="${day}" onchange="if (this.value) renderPlanning('schedule', this.value)">
      </label>
      ${presets.length ? `<label class="schedule-field">Недавние расписания
        <select class="workspace-select" onchange="applySchedulePreset(this)">
          <option value="">Выбрать расписание</option>
          ${presets.map(preset => `<option value="${escapeHTML(JSON.stringify(preset))}">${escapeHTML(preset.label)} · ${preset.start}–${preset.end}</option>`).join('')}
        </select>
      </label>` : ''}
      <label class="schedule-field">Что запланировано
        <input name="label" type="text" class="workspace-select" maxlength="60" placeholder="Пары, работа, встреча"
          value="${escapeHTML(schedule?.label || '')}">
      </label>
      <div class="schedule-fields">
        <label class="schedule-field">Начало <input name="start" type="time" class="workspace-select" required value="${schedule?.start || ''}"></label>
        <label class="schedule-field">Конец <input name="end" type="time" class="workspace-select" required value="${schedule?.end || ''}"></label>
      </div>
      <p class="planning-muted">Укажите занятое время вместе с дорогой. Aura покажет задачи, которые с ним пересекаются.</p>
      <div class="day-form-footer">
        ${schedule ? '<button type="button" class="workspace-secondary" onclick="saveDaySchedule(this.form, true)">Очистить расписание</button>' : ''}
        <button type="submit" class="workspace-primary">Сохранить расписание</button>
      </div>
    </form>`;
}

function applySchedulePreset(select) {
  if (!select.value) return;
  const schedule = getDaySchedule(JSON.parse(select.value));
  if (!schedule) return;
  for (const field of ['label', 'start', 'end']) select.form.elements[field].value = schedule[field];
  select.value = '';
}

function saveDaySchedule(form, clear = false) {
  const day = form.dataset.day;
  const schedule = clear ? null : getDaySchedule(Object.fromEntries(new FormData(form)));
  if (!clear && !schedule) {
    showToast('Укажите время окончания после начала.', 'orange');
    return;
  }
  const now = Math.max(Date.now(), (Number(state.lastModified) || 0) + 1);
  state.checkins[day] = { ...state.checkins[day], schedule, scheduleChangedAt: now };
  saveState();
  closeModal('planningModal');
  renderCurrentView(false);
  document.querySelector('#day-schedule-action, #task-schedule-action')?.focus({ preventScroll: true });
  showToast(clear ? 'Расписание очищено' : 'Расписание сохранено', 'green');
}

function getScheduleWindows(schedule, tasks) {
  const dayStart = 8 * 60;
  const dayEnd = 22 * 60;
  const busy = [[getScheduleMinutes(schedule.start), getScheduleMinutes(schedule.end)]];
  for (const task of tasks) {
    const time = normalizeTime24(task.time, '');
    const estimate = getTaskEstimate(task);
    if (!task.completed && time && estimate) {
      const start = getScheduleMinutes(time);
      busy.push([start, start + estimate]);
    }
  }

  const windows = [];
  let cursor = dayStart;
  for (const [start, end] of busy.sort((a, b) => a[0] - b[0])) {
    const nextStart = Math.min(start, dayEnd);
    if (nextStart > cursor) windows.push([cursor, nextStart]);
    cursor = Math.max(cursor, end);
  }
  if (cursor < dayEnd) windows.push([cursor, dayEnd]);
  return windows;
}

function getScheduleMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatScheduleMinutes(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function taskOverlapsSchedule(task, schedule) {
  const time = normalizeTime24(task.time, '');
  if (!schedule || task.completed || !time) return false;
  const start = getScheduleMinutes(time);
  return start < getScheduleMinutes(schedule.end) && start + (getTaskEstimate(task) || 1) > getScheduleMinutes(schedule.start);
}


function renderDaySchedule(day, tasks) {
  const schedule = getDaySchedule(state.checkins[day]?.schedule);
  const windows = schedule ? getScheduleWindows(schedule, tasks) : [];
  const conflicts = tasks.filter(task => taskOverlapsSchedule(task, schedule));
  return `
    <section class="day-card day-schedule" aria-labelledby="day-schedule-heading">
      <div class="day-card-head">
        <h2 id="day-schedule-heading">Расписание</h2>
        <button type="button" id="day-schedule-action" class="day-link" onclick="openPlanning('schedule')">${schedule ? 'Изменить' : 'Указать занятость'}</button>
      </div>
      ${schedule ? `
        <div class="schedule-window">
          <span>${escapeHTML(schedule.label)}</span><strong>${schedule.start}–${schedule.end}</strong>
        </div>
        <div class="schedule-study">
          <h3>Окна для учёбы</h3>
          ${windows.length ? `
            <ul aria-label="Свободные интервалы">
              ${windows.map(([start, end]) => `<li>${formatScheduleMinutes(start)}–${formatScheduleMinutes(end)}</li>`).join('')}
            </ul>`
            : '<p>Свободных окон нет.</p>'}
          <p>С 08:00 до 22:00, с учётом занятости и задач с указанными временем и длительностью.</p>
        </div>

        ${conflicts.length ? `<p class="day-warning">Пересекаются с расписанием</p>
          <ul class="schedule-conflicts">${conflicts.map(task => `<li><button type="button" class="day-link"
            data-task-id="${escapeHTML(task.id)}" onclick="openTaskDetail(this.dataset.taskId)">
            <span>${escapeHTML(task.time)}</span><span>${escapeHTML(task.title)}</span>
          </button></li>`).join('')}</ul>`
          : ''}`
        : '<p class="planning-muted">Добавьте время пар или работы, чтобы заметить пересечения с задачами.</p>'}
    </section>`;
}

function getDailyPriorities(day) {
  return state.tasks.filter(task => task.priorityDay === day && task.date === day)
    .sort((a, b) => (Number(a.priorityPinnedAt) || 0) - (Number(b.priorityPinnedAt) || 0) || a.id.localeCompare(b.id));
}

function getTaskEstimate(task) {
  return getDayMinutes(task.estimateMinutes);
}

function getDayMinutes(value) {
  const minutes = Number(value);
  return Number.isInteger(minutes) && minutes > 0 && minutes <= MAX_DAY_MINUTES ? minutes : 0;
}

function getDayLoad(priorities) {
  const pending = priorities.filter(task => !task.completed);
  const estimates = pending.map(getTaskEstimate);
  return {
    minutes: estimates.reduce((total, estimate) => total + estimate, 0),
    unestimated: estimates.filter(estimate => !estimate).length
  };
}

function renderDayLoad(day, priorities, available = getDayMinutes(state.checkins[day]?.planMinutes)) {
  const { minutes, unestimated } = getDayLoad(priorities);
  if (!priorities.some(task => !task.completed)) {
    return available ? `<span>Доступно ${available} мин</span>` : '';
  }
  return `<span${minutes > available && available ? ' class="day-warning"' : ''}>
    ${minutes || available ? `На задачи ${minutes} мин${available ? ` · доступно ${available} мин` : ''}` : 'Укажите время на главные задачи'}${unestimated && (minutes || available) ? ` · без оценки: ${unestimated}` : ''}${minutes > available && available ? ` · не хватает ${minutes - available} мин` : available > minutes && minutes && !unestimated ? ` · запас ${available - minutes} мин` : ''}
  </span>`;
}

function getDayPlanInput(form) {
  const date = form.dataset.day;
  const choices = [...form.querySelectorAll('input[name="priority"]')];
  const candidates = new Map(state.tasks.filter(task => task.date === date).map(task => [task.id, task]));
  const tasks = choices.filter(choice => candidates.has(choice.value)).map(choice => {
    const task = candidates.get(choice.value);
    return {
      task,
      selected: choice.checked && (!task.completed || task.priorityDay === date),
      estimate: getDayMinutes(form.elements.namedItem('estimate-' + task.id)?.value)
    };
  });
  return { choices, tasks, available: getDayMinutes(form.elements.available.value) };
}

function previewDayPlan(form) {
  const { choices, tasks, available } = getDayPlanInput(form);
  const priorities = tasks.filter(item => item.selected).map(({ task, estimate }) => ({ ...task, estimateMinutes: estimate }));
  choices.forEach(choice => { choice.disabled = !choice.checked && priorities.length >= DAILY_PRIORITY_LIMIT; });
  form.querySelector('#planning-priority-count').textContent = priorities.length;
  form.querySelector('#planning-day-load').innerHTML = renderDayLoad(form.dataset.day, priorities, available);
}

function saveDayPlan(form) {
  const day = getLocalDateStr();
  if (form.dataset.day !== day) {
    renderPlanning('priorities');
    showToast('Начался новый день. Проверьте обновлённый план.', 'orange');
    return;
  }
  const { tasks, available } = getDayPlanInput(form);
  if (tasks.filter(item => item.selected).length > DAILY_PRIORITY_LIMIT) {
    showToast('Выберите до трёх главных задач', 'orange');
    return;
  }
  const now = Math.max(Date.now(), (Number(state.lastModified) || 0) + 1);
  tasks.forEach(({ task, selected, estimate }, index) => {
    const wasPinned = task.priorityDay === day;
    if (selected !== wasPinned) {
      task.priorityDay = selected ? day : '';
      task.priorityPinnedAt = selected ? now + index : 0;
    }
    if (estimate !== getTaskEstimate(task)) task.estimateMinutes = estimate;
  });
  const previous = state.checkins[day] || {};
  if (available !== getDayMinutes(previous.planMinutes)) {
    state.checkins[day] = { ...previous, planMinutes: available, planChangedAt: now };
  }
  saveState();
  closeModal('planningModal');
  renderCurrentView(false);
  document.getElementById('day-plan-action')?.focus({ preventScroll: true });
  showToast('План дня сохранён', 'green');
}

function renderDayReview(day) {
  const entry = state.checkins[day] || {};
  const tasks = state.tasks.filter(task => task.date === day);
  const pending = tasks.filter(task => !task.completed).sort(compareTasksForPlanning);
  const done = tasks.length - pending.length;
  const focusMinutes = state.focusLogs.filter(log => log.date === day).reduce((sum, log) => sum + (Number(log.minutes) || 0), 0);
  return `
    <form class="day-plan-form" data-day="${day}" onsubmit="event.preventDefault(); saveDayReview(this)">
      <p class="planning-muted">Выполнено задач: ${done} из ${tasks.length} · Фокус: ${focusMinutes} мин</p>
      <fieldset>
        <legend>Уровень энергии</legend>
        <div class="day-energy">
          ${DAY_ENERGY_LEVELS.map((label, index) => `
            <label>
              <input class="aura-sr-only" type="radio" name="energy" value="${index + 1}" ${Number(entry.energy) === index + 1 ? 'checked' : ''}>
              <span class="workspace-secondary" title="${label}">${index + 1}<span class="aura-sr-only"> · ${label}</span></span>
            </label>
          `).join('')}
        </div>
      </fieldset>
      <label>Что получилось сегодня?
        <textarea name="note" rows="3" maxlength="1000" placeholder="Короткая заметка на память">${escapeHTML(entry.note || '')}</textarea>
      </label>
      ${pending.length ? `
        <fieldset>
          <legend>Перенести на завтра</legend>
          <p class="planning-muted mb-2">Отметьте задачи, которые хотите увидеть в завтрашнем плане.</p>
          ${pending.map(task => `
            <label class="planning-row planning-choice">
              <input name="moveTask" type="checkbox" value="${escapeHTML(task.id)}">
              <span>${escapeHTML(task.title)}</span>
            </label>
          `).join('')}
        </fieldset>
      ` : ''}
      <div class="day-form-footer">
        <button type="submit" class="workspace-primary">${entry.reviewedAt ? 'Сохранить итог' : 'Завершить день'}</button>
      </div>
    </form>`;
}

function saveDayReview(form) {
  const day = getLocalDateStr();
  if (form.dataset.day !== day) {
    renderPlanning('review');
    showToast('Начался новый день. Проверьте обновлённый список задач.', 'orange');
    return;
  }
  const formData = new FormData(form);
  const moveIds = new Set(formData.getAll('moveTask'));
  const tomorrow = offsetLocalDateStr(1, day);
  const moved = state.tasks.filter(task => task.date === day && !task.completed && moveIds.has(task.id));
  moved.forEach(task => {
    setTaskDate(task, tomorrow);
    task.priorityDay = '';
    task.priorityPinnedAt = 0;
  });
  const previous = state.checkins[day] || {};
  const now = Math.max(Date.now(), (Number(state.lastModified) || 0) + 1);
  state.checkins[day] = {
    ...previous,
    energy: Number(formData.get('energy')) || 0,
    note: String(formData.get('note') || '').trim().slice(0, 1000),
    reviewedAt: Number(previous.reviewedAt) || now,
    reviewChangedAt: now
  };
  saveState();
  closeModal('planningModal');
  renderCurrentView(false);
  document.getElementById('day-review-action')?.focus({ preventScroll: true });
  showToast(moved.length ? `Итог сохранён · перенесено задач: ${moved.length}` : 'Итог дня сохранён', 'green');
}

function focusOverviewControl(id) {
  const control = document.getElementById(id);
  control?.scrollIntoView({ block: 'center' });
  control?.focus({ preventScroll: true });
}

function renderTodayPlan(day, tasks, priorities) {
  const nextPriority = priorities.find(task => !task.completed);
  const nextTask = nextPriority || tasks.find(task => !task.completed);
  const hasSession = hasFocusSession();
  const nextLabel = nextPriority ? 'Главная задача' : nextTask ? 'Следующая задача' : 'План на сегодня';

  return `
    <section class="day-hero" aria-labelledby="today-plan-heading">
      <div class="day-hero-next">
        <h2 id="today-plan-heading">${nextLabel}</h2>
        ${nextTask ? `<button type="button" class="day-featured-task" data-task-id="${escapeHTML(nextTask.id)}" onclick="openTaskDetail(this.dataset.taskId)">${escapeHTML(nextTask.title)}</button>` : ''}
        ${!nextTask ? `<p>${tasks.length ? 'Все задачи на сегодня выполнены.' : 'Добавьте задачу, чтобы начать план дня.'}</p>` : ''}
        <div class="day-hero-actions">
          ${hasSession ? '' : nextTask ? `
            <button type="button" id="day-start-focus" class="day-hero-primary" data-task-id="${escapeHTML(nextTask.id)}" onclick="if (startFocusOnTask(this.dataset.taskId)) focusSessionControl()"><i data-lucide="play" aria-hidden="true"></i> Начать фокус</button>
          ` : `
            <button type="button" class="day-hero-primary" onclick="focusOverviewControl('overview-quick-input')"><i data-lucide="plus" aria-hidden="true"></i> Добавить задачу</button>
          `}
          <button type="button" id="day-plan-action" class="day-hero-link" onclick="openPlanning('priorities')">${priorities.length ? 'Изменить план' : 'Выбрать главное'}</button>
        </div>
        ${hasSession ? '' : renderFocusSetup(state.tasks, day)}
      </div>
    </section>`;
}

function renderDayWeek(today) {
  const { start } = getPlanningWeek();
  const scheduledDays = new Set(state.tasks.filter(task => !task.completed && task.date).map(task => task.date));
  return `<ol class="day-week" aria-label="Дни текущей недели">
    ${Array.from({ length: 7 }, (_, index) => {
      const day = offsetLocalDateStr(index, start);
      const date = parseLocalDate(day);
      const short = date.toLocaleDateString('ru-RU', { weekday: 'short' });
      const label = date.toLocaleDateString('ru-RU', { weekday: 'long', month: 'long', day: 'numeric' });
      const hasTasks = scheduledDays.has(day);
      return `<li ${day === today ? 'aria-current="date"' : ''}>
        <time datetime="${day}">
          <span aria-hidden="true">${short}</span><strong aria-hidden="true">${date.getDate()}</strong>
          <span class="aura-sr-only">${label}${hasTasks ? ', есть задачи' : ''}</span>
        </time>
        ${hasTasks ? '<span class="day-dot" aria-hidden="true"></span>' : ''}
      </li>`;
    }).join('')}
  </ol>`;
}

function renderOverviewTasks(day, tasks, priorities) {
  const done = tasks.filter(task => task.completed).length;
  const pinned = new Set(priorities.map(task => task.id));
  const others = tasks.filter(task => !pinned.has(task.id));
  const inboxCount = state.tasks.filter(task => !task.completed && !task.date).length;
  const overdueCount = state.tasks.filter(task => !task.completed && task.date && task.date < day).length;
  const renderStack = items => `<div class="day-task-stack">${items.map(task => renderSwipeableTaskCard(task)).join('')}</div>`;
  return `
    <section class="day-card day-tasks" aria-labelledby="day-task-heading">
      <div class="day-card-head">
        <h2 id="day-task-heading">Задачи на сегодня</h2>
        <button type="button" class="day-link" onclick="openOverviewTasks()">Все задачи <i data-lucide="arrow-up-right" aria-hidden="true"></i></button>
      </div>
      ${tasks.length ? `<div class="task-completion-summary">
        <span>Выполнено ${done} из ${tasks.length}</span>
        <progress class="day-progress" value="${done}" max="${tasks.length}" aria-label="Прогресс задач на сегодня"></progress>
      </div>` : ''}
      <div class="overview-quick relative z-20">
        <div class="overview-quick-field">
          <div class="pl-2 text-[#8E8E93]"><i data-lucide="plus" class="w-4 h-4" aria-hidden="true"></i></div>
          <input id="overview-quick-input" type="text" placeholder="Название задачи"
            aria-label="Быстро добавить задачу" oninput="handleQuickSlashInput(this.value)" onkeydown="handleQuickInputKeydown(event)"
            autocomplete="off" class="min-w-0 flex-1 bg-transparent py-2 text-[14px] text-white placeholder-[#8E8E93] focus:outline-none">
          <button type="button" onclick="handleQuickOverviewTask()" class="workspace-primary shrink-0">Добавить</button>
        </div>
        <p class="day-quick-example">Можно указать срок: «Отчёт завтра 14:00».</p>
        <div id="slash-cmd-menu" class="hidden ios-glass border"></div>
      </div>
      ${priorities.length ? `
        <h3 class="day-task-heading">Главные задачи дня</h3>
        <p class="day-estimate">${renderDayLoad(day, priorities)}</p>
        ${renderStack(priorities)}
      ` : ''}
      ${others.length ? `
        ${priorities.length ? '<h3 class="day-task-heading">Остальные задачи</h3>' : ''}
        ${renderStack(others)}
      ` : ''}
      ${tasks.length ? '' : '<p class="day-empty">На сегодня пока нет задач.</p>'}
      <div class="day-card-foot">
        <button type="button" class="day-link" onclick="openPlanning('week')"><i data-lucide="calendar-days" aria-hidden="true"></i> Обзор недели</button>
        ${inboxCount ? `<button type="button" class="day-link" onclick="openPlanning('inbox')"><i data-lucide="inbox" aria-hidden="true"></i> Входящие · ${inboxCount}</button>` : ''}
        ${overdueCount ? `<button type="button" class="day-link" onclick="openOverviewTasks('overdue')"><i data-lucide="clock" aria-hidden="true"></i> Просрочено · ${overdueCount}</button>` : ''}
      </div>
    </section>`;
}

function renderFocusSetup(tasks, day) {
  const openTasks = tasks.filter(task => !task.completed)
    .sort((a, b) => Number(b.date === day) - Number(a.date === day) || compareTasksForPlanning(a, b));
  return `
    <details class="focus-setup">
      <summary id="focus-setup-trigger">Настройки фокуса</summary>
      <form class="focus-setup-form" onchange="saveFocusSetup(this)" onsubmit="event.preventDefault(); startConfiguredFocus(this)">
        <div class="focus-setup-fields">
          <label>Режим
            <select class="workspace-select" name="mode">
              <option value="pomodoro" ${focusState.mode === 'pomodoro' ? 'selected' : ''}>Таймер</option>
              <option value="stopwatch" ${focusState.mode === 'stopwatch' ? 'selected' : ''}>Секундомер</option>
            </select>
          </label>
          <label ${focusState.mode === 'stopwatch' ? 'hidden' : ''}>Длительность
            <select class="workspace-select" name="duration" ${focusState.mode === 'stopwatch' ? 'disabled' : ''}>
              ${[...new Set([15, 25, 45, 60, focusState.durationMins])].sort((a, b) => a - b).map(minutes => `
                <option value="${minutes}" ${focusState.durationMins === minutes ? 'selected' : ''}>${minutes} мин</option>
              `).join('')}
            </select>
          </label>
        </div>
        <label>Задача
          <select class="workspace-select" name="task">
            <option value="">Без привязки к задаче</option>
            ${openTasks.map(task => `<option value="${escapeHTML(task.id)}">${escapeHTML(task.title)}</option>`).join('')}
          </select>
        </label>
        <div class="focus-setup-actions">
          <label><input name="sound" type="checkbox" ${focusState.soundEnabled ? 'checked' : ''}> Звуковой сигнал</label>
          <button type="submit" class="workspace-primary">Начать сессию</button>
        </div>
      </form>
    </details>`;
}


function renderOverviewHabits(day) {
  const done = state.habits.filter(habit => habit.history.includes(day)).length;
  return `
    <section class="day-card day-habits" aria-labelledby="day-habits-heading">
      <div class="day-card-head">
        <h2 id="day-habits-heading">Привычки</h2>
        <button type="button" class="day-link" onclick="openCreateModal('habit')">Добавить</button>
      </div>
      ${state.habits.length ? `
        <p class="day-habits-progress">Сегодня · ${done} из ${state.habits.length}</p>
        <div class="day-habit-list">
          ${state.habits.map(habit => {
            const done = habit.history.includes(day);
            return `<button type="button" class="day-habit-row" data-completion-key="habit-${habit.id}-${day}" aria-pressed="${done}" onclick="toggleHabitDate('${habit.id}', '${day}', event)">
              <span aria-hidden="true">${escapeHTML(habit.icon)}</span>
              <span class="day-habit-name">${escapeHTML(habit.name)}</span>
              <span class="day-habit-check" aria-hidden="true">${done ? '<i data-lucide="check"></i>' : ''}</span>
            </button>`;
          }).join('')}
        </div>
      ` : '<p class="day-empty">Нет привычек на сегодня.</p>'}
    </section>`;
}

function renderOverviewReview(day) {
  const entry = state.checkins[day] || {};
  return `
    <section class="day-card day-review" aria-labelledby="day-review-heading">
      <div class="day-card-head">
        <h2 id="day-review-heading">Итог дня</h2>
        <button type="button" class="day-link" id="day-review-action" onclick="openPlanning('review')">
          <i data-lucide="${entry.reviewedAt ? 'pencil' : 'moon'}" aria-hidden="true"></i>
          ${entry.reviewedAt ? 'Изменить' : 'Подвести итог'}
        </button>
      </div>
      ${entry.reviewedAt ? '<p class="day-positive">Итог сохранён</p>' : '<p>Добавьте заметку и перенесите незавершённые задачи.</p>'}
      ${entry.note ? `<p class="day-review-note">${escapeHTML(entry.note)}</p>` : ''}
    </section>`;
}

function renderOverviewView() {
  const day = getLocalDateStr();
  const tasks = state.tasks.filter(task => task.date === day).sort(compareTasksForPlanning);
  const priorities = getDailyPriorities(day).slice(0, DAILY_PRIORITY_LIMIT);
  return `
    ${renderDayWeek(day)}
    <div class="day-grid">
      ${renderTodayPlan(day, tasks, priorities)}
      <div class="day-column day-column-side">
        ${renderDaySchedule(day, tasks)}
        ${renderOverviewHabits(day)}
      </div>
      <div class="day-column day-column-main">
        ${renderOverviewTasks(day, tasks, priorities)}
        ${renderOverviewReview(day)}
      </div>
    </div>`;
}
