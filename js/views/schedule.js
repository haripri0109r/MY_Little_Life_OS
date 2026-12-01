/* ==========================================================================
   My Little Life OS — Daily, Weekly & Calendar Views
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  const viewState = {
    mode: 'daily', // 'daily' | 'weekly' | 'calendar'
    focusDate: null,
    calendarMonthOffset: 0
  };

  function renderSchedule(container) {
    const { Store, Utils, UI, Modal, Toast } = LifeOS;
    const today = Utils.todayKey();
    if (!viewState.focusDate) viewState.focusDate = today;

    const state = Store.getState();
    const lp = state.leavePlan;
    const freeSet = new Set(lp.freeDays || []);
    const allTasks = Store.getTasks();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Daily, Weekly &amp; Calendar</h1>
          <p class="page-subtitle">Zoom in on today's calm timeline, organize your week, or see your whole leave at a glance.</p>
        </div>

        <div class="segmented-tabs" role="tablist">
          <button class="segmented-tab ${viewState.mode === 'daily' ? 'active' : ''}" type="button" data-mode="daily">Daily</button>
          <button class="segmented-tab ${viewState.mode === 'weekly' ? 'active' : ''}" type="button" data-mode="weekly">Weekly</button>
          <button class="segmented-tab ${viewState.mode === 'calendar' ? 'active' : ''}" type="button" data-mode="calendar">Calendar</button>
        </div>
      </div>

      <div id="schedule-stage"></div>
    `;

    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewState.mode = btn.dataset.mode;
        renderSchedule(container);
      });
    });

    const stage = container.querySelector('#schedule-stage');
    if (viewState.mode === 'daily') renderDaily(stage, allTasks, freeSet);
    else if (viewState.mode === 'weekly') renderWeekly(stage, allTasks, freeSet);
    else renderCalendar(stage, allTasks, freeSet, lp);
  }

  /* ---- 1. Daily View + Simple Visual Timeline ---- */
  function renderDaily(stage, allTasks, freeSet) {
    const { Store, Utils, UI, Modal } = LifeOS;
    const dateKey = viewState.focusDate;
    const dayTasks = allTasks.filter((t) => t.plannedDate === dateKey);
    const timed = dayTasks
      .filter((t) => t.startTime)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const untimed = dayTasks.filter((t) => !t.startTime);
    const isFree = freeSet.has(dateKey);

    const hours = [];
    for (let h = 7; h <= 22; h++) hours.push(h);

    const tasksByHour = {};
    timed.forEach((t) => {
      const h = Math.max(7, Math.min(22, parseInt(t.startTime.split(':')[0], 10) || 9));
      tasksByHour[h] = tasksByHour[h] || [];
      tasksByHour[h].push(t);
    });

    stage.innerHTML = `
      <div class="schedule-nav-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" type="button" id="day-prev">← Prev</button>
          <button class="btn btn-soft btn-sm" type="button" id="day-today">Today</button>
          <button class="btn btn-soft btn-sm" type="button" id="day-next">Next →</button>
          <strong style="font-family:var(--font-display);font-size:1.1rem;margin-left:6px;">${Utils.escapeHtml(Utils.formatFullDate(dateKey))}</strong>
          ${isFree ? '<span class="pill" style="background:var(--sage-soft);color:var(--sage-deep);">🌿 Free Day</span>' : ''}
        </div>
        <button class="btn btn-primary btn-sm" type="button" id="day-add-btn">+ Add to this day</button>
      </div>

      <div class="daily-grid">
        <!-- Simple Visual Timeline -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Day Timeline</h2>
              <p class="card-subtitle">Scheduled blocks with start times. Hover any hour to drop in a gentle block.</p>
            </div>
          </div>

          <div class="timeline-list" id="daily-timeline">
            ${hours
              .map((h) => {
                const hh = `${String(h).padStart(2, '0')}:00`;
                const items = tasksByHour[h] || [];
                return `
                  <div class="timeline-slot">
                    <div class="timeline-hour">${Utils.formatTime(hh)}</div>
                    <div class="timeline-cards">
                      ${items
                        .map((t) => {
                          const sw = Store.getCategoryStyle(t.categoryId);
                          return `
                            <div class="timeline-event" data-edit-event="${t.id}" style="background:${sw.bg};border-left-color:${sw.color};color:${sw.text};${t.status === 'completed' ? 'opacity:0.6;text-decoration:line-through;' : ''}">
                              <div>
                                <div style="font-weight:600;font-size:0.88rem;">${t.isBig3 ? '★ ' : ''}${Utils.escapeHtml(t.title)}</div>
                                <div style="font-size:0.75rem;opacity:0.85;">${Utils.formatTime(t.startTime)}${t.duration ? ` · ${Utils.formatDuration(t.duration)}` : ''}</div>
                              </div>
                              <button class="btn btn-ghost btn-sm" type="button" data-quick-done="${t.id}" style="padding:3px 8px;color:inherit;">
                                ${t.status === 'completed' ? '✓ Done' : 'Done'}
                              </button>
                            </div>
                          `;
                        })
                        .join('')}
                      <button class="timeline-empty-btn" type="button" data-add-at-hour="${hh}">+ Schedule around ${Utils.formatTime(hh)}</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- Flexible / Untimed Tasks -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Flexible Tasks</h2>
              <p class="card-subtitle">Planned for this day with no strict clock time.</p>
            </div>
            <span class="pill pill-neutral">${untimed.length}</span>
          </div>

          <div id="daily-untimed-list" style="display:flex;flex-direction:column;gap:9px;">
            ${untimed.length
              ? untimed.map((t) => UI.renderTaskRow(t, { showDate: false, showSubtasks: true })).join('')
              : `<div class="card-subtle" style="text-align:center;font-size:0.85rem;color:var(--ink-muted);">
                  No unscheduled tasks on this day. Everything either has a time block or the day is wide open.
                </div>`}
          </div>
        </section>
      </div>
    `;

    stage.querySelector('#day-prev').addEventListener('click', () => {
      viewState.focusDate = Utils.addDays(viewState.focusDate, -1);
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#day-today').addEventListener('click', () => {
      viewState.focusDate = Utils.todayKey();
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#day-next').addEventListener('click', () => {
      viewState.focusDate = Utils.addDays(viewState.focusDate, 1);
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#day-add-btn').addEventListener('click', () => {
      Modal.openTaskModal({ plannedDate: dateKey });
    });

    stage.querySelector('#daily-timeline').addEventListener('click', (e) => {
      const doneBtn = e.target.closest('[data-quick-done]');
      if (doneBtn) {
        e.stopPropagation();
        const t = Store.toggleTaskComplete(doneBtn.dataset.quickDone);
        if (t && t.status === 'completed') LifeOS.Toast.celebrate(doneBtn);
        return;
      }
      const ev = e.target.closest('[data-edit-event]');
      if (ev) {
        Modal.openTaskModal({ taskId: ev.dataset.editEvent });
        return;
      }
      const addSlot = e.target.closest('[data-add-at-hour]');
      if (addSlot) {
        Modal.openTaskModal({ plannedDate: dateKey, startTime: addSlot.dataset.addAtHour });
      }
    });

    UI.bindTaskListEvents(stage.querySelector('#daily-untimed-list'));
  }

  /* ---- 2. Weekly View (7-Day Board with Drag Between Days) ---- */
  function renderWeekly(stage, allTasks, freeSet) {
    const { Store, Utils, Modal, Toast } = LifeOS;
    const today = Utils.todayKey();
    const weekStart = Utils.startOfWeek(viewState.focusDate);
    const weekDays = Array.from({ length: 7 }, (_, i) => Utils.addDays(weekStart, i));

    stage.innerHTML = `
      <div class="schedule-nav-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" type="button" id="wk-prev">← Prev Week</button>
          <button class="btn btn-soft btn-sm" type="button" id="wk-this">This Week</button>
          <button class="btn btn-soft btn-sm" type="button" id="wk-next">Next Week →</button>
          <strong style="font-family:var(--font-display);font-size:1.08rem;margin-left:6px;">
            ${Utils.escapeHtml(Utils.formatShortDate(weekDays[0]))} – ${Utils.escapeHtml(Utils.formatShortDate(weekDays[6]))}
          </strong>
        </div>
        <span style="font-size:0.8rem;color:var(--ink-muted);">Drag any task card across days to rebalance your week.</span>
      </div>

      <div class="week-grid" id="week-board">
        ${weekDays
          .map((d) => {
            const dObj = Utils.parseDateKey(d);
            const tasks = allTasks.filter((t) => t.plannedDate === d);
            const isFree = freeSet.has(d);
            return `
              <div class="week-col ${d === today ? 'is-today' : ''} ${isFree ? 'is-free' : ''}" data-week-day="${d}">
                <div class="week-col-head">
                  <div>
                    <div style="font-size:0.74rem;color:var(--ink-muted);text-transform:uppercase;font-weight:600;">${Utils.formatWeekdayShort(d)}</div>
                    <div style="font-family:var(--font-display);font-size:1.12rem;font-weight:600;">${dObj.getDate()} ${dObj.toLocaleDateString(undefined, { month: 'short' })}</div>
                  </div>
                  <button class="btn btn-ghost btn-sm" type="button" data-week-add="${d}" title="Add task to this day" style="padding:2px 7px;">+</button>
                </div>

                ${isFree ? '<span class="pill" style="background:var(--sage-soft);color:var(--sage-deep);align-self:flex-start;">🌿 Free Day</span>' : ''}

                <div style="display:flex;flex-direction:column;gap:7px;flex:1;">
                  ${tasks.length
                    ? tasks
                        .map((t) => {
                          const sw = Store.getCategoryStyle(t.categoryId);
                          return `
                            <div class="week-task-card ${t.status === 'completed' ? 'done' : ''}" draggable="true" data-wk-task="${t.id}" style="border-left:3px solid ${sw.color};">
                              <div style="font-weight:500;line-height:1.35;">${t.isBig3 ? '★ ' : ''}${Utils.escapeHtml(t.title)}</div>
                              <div style="font-size:0.72rem;color:var(--ink-muted);margin-top:4px;display:flex;justify-content:space-between;">
                                <span>${t.startTime ? Utils.formatTime(t.startTime) : 'Flexible'}</span>
                                <span>${t.duration ? Utils.formatDuration(t.duration) : ''}</span>
                              </div>
                            </div>
                          `;
                        })
                        .join('')
                    : `<div style="font-size:0.77rem;color:var(--ink-muted);padding:10px 4px;">Open day</div>`}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    stage.querySelector('#wk-prev').addEventListener('click', () => {
      viewState.focusDate = Utils.addDays(viewState.focusDate, -7);
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#wk-this').addEventListener('click', () => {
      viewState.focusDate = Utils.todayKey();
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#wk-next').addEventListener('click', () => {
      viewState.focusDate = Utils.addDays(viewState.focusDate, 7);
      renderSchedule(stage.parentElement);
    });

    const board = stage.querySelector('#week-board');
    board.addEventListener('click', (e) => {
      const add = e.target.closest('[data-week-add]');
      if (add) {
        Modal.openTaskModal({ plannedDate: add.dataset.weekAdd });
        return;
      }
      const card = e.target.closest('[data-wk-task]');
      if (card) {
        Modal.openTaskModal({ taskId: card.dataset.wkTask });
      }
    });

    board.addEventListener('dragstart', (e) => {
      const card = e.target.closest('[data-wk-task]');
      if (!card) return;
      e.dataTransfer.setData('text/plain', card.dataset.wkTask);
      e.dataTransfer.effectAllowed = 'move';
    });

    board.addEventListener('dragover', (e) => {
      const col = e.target.closest('[data-week-day]');
      if (!col) return;
      e.preventDefault();
      board.querySelectorAll('.drop-target').forEach((el) => el.classList.remove('drop-target'));
      col.classList.add('drop-target');
    });

    board.addEventListener('dragleave', (e) => {
      const col = e.target.closest('[data-week-day]');
      if (col) col.classList.remove('drop-target');
    });

    board.addEventListener('drop', (e) => {
      const col = e.target.closest('[data-week-day]');
      if (!col) return;
      e.preventDefault();
      col.classList.remove('drop-target');
      const taskId = e.dataTransfer.getData('text/plain');
      if (taskId) {
        const existing = Store.getState().tasks.find((t) => t.id === taskId);
        if (existing && existing.plannedDate !== col.dataset.weekDay) {
          Store.updateTask(taskId, { plannedDate: col.dataset.weekDay, isBig3: false });
          Toast.show(`Moved to ${Utils.formatShortDate(col.dataset.weekDay)}.`, 'soft-sage');
        }
      }
    });
  }

  /* ---- 3. Calendar View (Month & Full Leave Overview) ---- */
  function renderCalendar(stage, allTasks, freeSet, lp) {
    const { Store, Utils, Modal } = LifeOS;
    const today = Utils.todayKey();
    const baseDate = Utils.parseDateKey(today);
    const viewMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + viewState.calendarMonthOffset, 1);
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const monthTitle = viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const firstDayIdx = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
    const startGridDate = new Date(year, month, 1 - firstDayIdx);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startGridDate);
      d.setDate(startGridDate.getDate() + i);
      cells.push({ key: Utils.toDateKey(d), inMonth: d.getMonth() === month, dayNum: d.getDate() });
    }

    stage.innerHTML = `
      <div class="schedule-nav-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" type="button" id="cal-prev">← Prev</button>
          <button class="btn btn-soft btn-sm" type="button" id="cal-now">This Month</button>
          <button class="btn btn-soft btn-sm" type="button" id="cal-next">Next →</button>
          <strong style="font-family:var(--font-display);font-size:1.15rem;margin-left:6px;">${monthTitle}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:10px;font-size:0.78rem;color:var(--ink-muted);">
          <span><span class="pill-dot" style="display:inline-block;background:var(--lavender);"></span> Leave period</span>
          <span><span class="pill-dot" style="display:inline-block;background:var(--sage);"></span> Free day</span>
        </div>
      </div>

      <section class="card">
        <div class="month-weekdays">
          <div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div><div>Sun</div>
        </div>
        <div class="month-grid" id="month-cal-grid">
          ${cells
            .map((c) => {
              const tasks = allTasks.filter((t) => t.plannedDate === c.key);
              const inLeave = lp.startDate && lp.endDate && c.key >= lp.startDate && c.key <= lp.endDate;
              const isFree = freeSet.has(c.key);
              return `
                <div class="month-cell ${c.inMonth ? '' : 'other-month'} ${inLeave ? 'in-leave' : ''} ${isFree ? 'is-free' : ''} ${c.key === today ? 'is-today' : ''}" data-cal-day="${c.key}">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span style="font-weight:600;font-size:0.84rem;">${c.dayNum}</span>
                    ${isFree ? '<span style="font-size:0.7rem;" title="Free Day">🌿</span>' : ''}
                  </div>
                  ${tasks
                    .slice(0, 2)
                    .map((t) => {
                      const sw = Store.getCategoryStyle(t.categoryId);
                      return `<div class="leave-mini-task" style="background:${sw.bg};color:${sw.text};${t.status === 'completed' ? 'opacity:0.55;text-decoration:line-through;' : ''}">${Utils.escapeHtml(t.title)}</div>`;
                    })
                    .join('')}
                  ${tasks.length > 2 ? `<div style="font-size:0.68rem;color:var(--ink-muted);">+${tasks.length - 2} more</div>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    stage.querySelector('#cal-prev').addEventListener('click', () => {
      viewState.calendarMonthOffset--;
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#cal-now').addEventListener('click', () => {
      viewState.calendarMonthOffset = 0;
      renderSchedule(stage.parentElement);
    });
    stage.querySelector('#cal-next').addEventListener('click', () => {
      viewState.calendarMonthOffset++;
      renderSchedule(stage.parentElement);
    });

    stage.querySelector('#month-cal-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-day]');
      if (!cell) return;
      viewState.focusDate = cell.dataset.calDay;
      viewState.mode = 'daily';
      renderSchedule(stage.parentElement);
    });
  }

  LifeOS.Views.schedule = renderSchedule;
})(window.LifeOS);

