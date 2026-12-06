const DAILY_PRIORITY_LIMIT = 3;
const MAX_DAY_MINUTES = 1440;
const DAY_ENERGY_LEVELS = ['Низкая', 'Ниже обычной', 'Средняя', 'Высокая', 'Очень высокая'];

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
  const load = available ? `${minutes} из ${available} мин` : `${minutes} мин`;
  return `<span${minutes > available && available ? ' class="day-warning"' : ''}>
    ${minutes || available ? `Осталось в плане ${load}` : 'Укажите время на главные задачи'}${unestimated && (minutes || available) ? ` · без оценки: ${unestimated}` : ''}${minutes > available && available ? ` · превышение на ${minutes - available} мин` : ''}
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
    task.date = tomorrow;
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
  const date = parseLocalDate(day);
  const weekday = date.toLocaleDateString('ru-RU', { weekday: 'long' });
  const dateLabel = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const nextPriority = priorities.find(task => !task.completed);
  const nextTask = nextPriority || tasks.find(task => !task.completed);
  const done = tasks.filter(task => task.completed).length;
  const hasSession = focusState.running || getFocusElapsedMs() > 0;
  const sessionTask = hasSession && state.tasks.find(task => task.id === focusState.linkedTaskId);
  const featuredTask = hasSession ? sessionTask : nextTask;
  const nextLabel = hasSession ? (focusState.running ? 'Фокус-сессия идёт' : 'Фокус-сессия на паузе')
    : nextPriority ? 'Главная задача' : nextTask ? 'Следующая задача' : 'План на сегодня';

  return `
    <section class="day-hero" aria-labelledby="today-plan-heading">
      <div>
        <p class="day-caption"><time datetime="${day}">${dateLabel}</time></p>
        <h2 id="today-plan-heading">${weekday.charAt(0).toUpperCase() + weekday.slice(1)}</h2>
        <p class="day-progress-label">${tasks.length ? `Выполнено задач: ${done} из ${tasks.length}` : 'На сегодня пока нет задач.'}</p>
        ${tasks.length ? `<progress class="day-progress" value="${done}" max="${tasks.length}" aria-label="Прогресс задач на сегодня"></progress>` : ''}
      </div>
      <div class="day-hero-next">
        <h3>${nextLabel}</h3>
        ${featuredTask ? `<button type="button" class="day-featured-task" data-task-id="${escapeHTML(featuredTask.id)}" onclick="openTaskDetail(this.dataset.taskId)">${escapeHTML(featuredTask.title)}</button>` : ''}
        ${!featuredTask && !hasSession ? `<p>${tasks.length ? 'Можете подвести итоги или добавить ещё задачу.' : 'Добавьте задачу, с которой хотите начать.'}</p>` : ''}
        <div class="day-hero-actions">
          ${hasSession ? `
            <button type="button" class="day-hero-primary" onclick="focusOverviewControl('overview-focus-timer')"><i data-lucide="timer" aria-hidden="true"></i> К таймеру</button>
          ` : nextTask ? `
            <button type="button" class="day-hero-primary" data-task-id="${escapeHTML(nextTask.id)}" onclick="if (startFocusOnTask(this.dataset.taskId)) focusOverviewControl('overview-focus-timer')"><i data-lucide="play" aria-hidden="true"></i> Начать фокус</button>
          ` : `
            <button type="button" class="day-hero-primary" onclick="focusOverviewControl('overview-quick-input')"><i data-lucide="plus" aria-hidden="true"></i> Добавить задачу</button>
          `}
          <button type="button" id="day-plan-action" class="day-hero-link" onclick="openPlanning('priorities')">${priorities.length ? 'Изменить план' : 'Составить план'}</button>
        </div>
      </div>
    </section>`;
}

function renderDayWeek(today) {
  const { start } = getPlanningWeek();
  const scheduledDays = new Set(state.tasks.filter(task => !task.completed && task.date).map(task => task.date));
  return `<nav class="day-week" aria-label="Дни текущей недели">
    ${Array.from({ length: 7 }, (_, index) => {
      const day = offsetLocalDateStr(index, start);
      const date = parseLocalDate(day);
      const short = date.toLocaleDateString('ru-RU', { weekday: 'short' });
      const label = date.toLocaleDateString('ru-RU', { weekday: 'long', month: 'long', day: 'numeric' });
      return `<button type="button" onclick="openOverviewTasks('date', '${day}')" aria-label="${label}${scheduledDays.has(day) ? ', есть задачи' : ''}" ${day === today ? 'aria-current="date"' : ''}>
        <span>${short}</span><strong>${date.getDate()}</strong><span class="day-dot" aria-hidden="true" ${scheduledDays.has(day) ? '' : 'hidden'}></span>
      </button>`;
    }).join('')}
  </nav>`;
}

function renderOverviewTasks(day, tasks, priorities) {
  const pinned = new Set(priorities.map(task => task.id));
  const others = tasks.filter(task => !pinned.has(task.id));
  const inboxCount = state.tasks.filter(task => !task.completed && !task.date).length;
  const overdueCount = state.tasks.filter(task => !task.completed && task.date && task.date < day).length;
  const renderStack = items => `<div class="day-task-stack">${items.map(task => renderSwipeableTaskCard(task)).join('')}</div>`;
  return `
    <section class="day-card day-tasks" aria-labelledby="day-task-heading">
      <div class="day-card-head">
        <h2 id="day-task-heading">Задачи</h2>
        <button type="button" class="day-link" onclick="openOverviewTasks()">В планер <i data-lucide="arrow-up-right" aria-hidden="true"></i></button>
      </div>
      <div class="overview-quick relative z-20">
        <div class="overview-quick-field">
          <div class="pl-2 text-[#8E8E93]"><i data-lucide="plus" class="w-4 h-4" aria-hidden="true"></i></div>
          <input id="overview-quick-input" type="text" placeholder="Что нужно сделать?"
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
      ${tasks.length ? '' : '<p class="day-empty">Добавленные на сегодня задачи появятся здесь.</p>'}
      <div class="day-card-foot">
        <button type="button" class="day-link" onclick="openPlanning('week')"><i data-lucide="calendar-days" aria-hidden="true"></i> Обзор недели</button>
        ${inboxCount ? `<button type="button" class="day-link" onclick="openPlanning('inbox')"><i data-lucide="inbox" aria-hidden="true"></i> Входящие · ${inboxCount}</button>` : ''}
        ${overdueCount ? `<button type="button" class="day-link" onclick="openOverviewTasks('overdue')"><i data-lucide="clock" aria-hidden="true"></i> Просрочено · ${overdueCount}</button>` : ''}
      </div>
    </section>`;
}

function renderOverviewTimer(day) {
  const linkedTask = state.tasks.find(task => task.id === focusState.linkedTaskId);
  const sessionActive = focusState.running || getFocusElapsedMs() > 0;
  const locked = sessionActive ? 'disabled' : '';
  const openTasks = state.tasks.filter(task => !task.completed)
    .sort((a, b) => Number(b.date === day) - Number(a.date === day) || compareTasksForPlanning(a, b));
  if (linkedTask?.completed) openTasks.push(linkedTask);
  return `
    <section id="overview-focus-timer" tabindex="-1" aria-labelledby="focus-session-heading" class="day-card day-focus">
      <div class="day-card-head">
        <h2 id="focus-session-heading">Фокус</h2>
        <button type="button" onclick="toggleFocusSound()" class="day-icon-button"
          aria-pressed="${focusState.soundEnabled}" aria-label="Звуковой сигнал таймера">
          <i data-lucide="${focusState.soundEnabled ? 'volume-2' : 'volume-x'}" aria-hidden="true"></i>
        </button>
      </div>
      <div class="day-timer-row">
        <div id="focus-clock-main" class="day-clock">${formatTimerClock(getFocusDisplaySeconds())}</div>
        <div class="flex items-center gap-1">
          <button type="button" onclick="toggleFocusTimer()" class="workspace-primary">${focusState.running ? 'Пауза' : 'Старт'}</button>
          <button type="button" onclick="finishFocusSession()" aria-label="Завершить и записать в статистику" class="day-icon-button">
            <i data-lucide="check" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="day-timer-options">
        ${focusState.mode === 'pomodoro' ? `
          <div class="workspace-segments" role="group" aria-label="Длительность фокус-сессии">
            ${[15, 25, 45, 60].map(minutes => `<button type="button" onclick="setFocusDuration(${minutes})" ${locked}
              aria-pressed="${focusState.durationMins === minutes}">${minutes} мин</button>`).join('')}
          </div>` : ''}
        <button type="button" class="day-link" onclick="toggleFocusMode()" ${locked}>${focusState.mode === 'pomodoro' ? 'Секундомер' : 'Таймер'}</button>
      </div>
      <select id="focus-linked-task" aria-label="Задача фокус-сессии" onchange="setOverviewFocusTask(this.value)" class="workspace-select" ${locked}>
        <option value="">Без привязки к задаче</option>
        ${openTasks.map(task => `<option value="${escapeHTML(task.id)}" ${focusState.linkedTaskId === task.id ? 'selected' : ''}>${escapeHTML(task.title)}</option>`).join('')}
      </select>
    </section>`;
}

function renderOverviewHabits(day) {
  return `
    <section class="day-card day-habits" aria-labelledby="day-habits-heading">
      <div class="day-card-head">
        <h2 id="day-habits-heading">Привычки</h2>
        <button type="button" class="day-link" onclick="openCreateModal('habit')">Добавить</button>
      </div>
      ${state.habits.length ? `
        <div class="day-habit-list">
          ${state.habits.map(habit => {
            const done = habit.history.includes(day);
            return `<button type="button" class="day-habit-row" aria-pressed="${done}" onclick="toggleHabitDate('${habit.id}', '${day}', event)">
              <span aria-hidden="true">${escapeHTML(habit.icon)}</span>
              <span class="day-habit-name">${escapeHTML(habit.name)}</span>
              <span class="day-habit-check" aria-hidden="true">${done ? '<i data-lucide="check"></i>' : ''}</span>
            </button>`;
          }).join('')}
        </div>
      ` : '<p class="day-empty">Добавьте привычку, которую хотите отмечать здесь каждый день.</p>'}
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
      ${entry.reviewedAt ? '<p class="day-positive">День подведён</p>' : '<p>Запишите, что получилось, и решите, какие задачи перенести на завтра.</p>'}
      ${entry.note ? `<p class="day-review-note">${escapeHTML(entry.note)}</p>` : ''}
    </section>`;
}

function renderOverviewView() {
  const day = getLocalDateStr();
  const tasks = state.tasks.filter(task => task.date === day).sort(compareTasksForPlanning);
  const priorities = getDailyPriorities(day).slice(0, DAILY_PRIORITY_LIMIT);
  return `
    ${renderTodayPlan(day, tasks, priorities)}
    ${renderDayWeek(day)}
    <div class="day-grid">
      ${renderOverviewTasks(day, tasks, priorities)}
      ${renderOverviewTimer(day)}
      ${renderOverviewHabits(day)}
      ${renderOverviewReview(day)}
    </div>`;
}
