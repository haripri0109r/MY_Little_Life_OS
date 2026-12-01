/* ==========================================================================
   My Little Life OS — Leave Planning Mode ("Plan My Leave")
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  let selectedDate = null;

  function renderLeave(container) {
    const { Store, Utils, UI, Modal, Toast } = LifeOS;
    const state = Store.getState();
    const lp = state.leavePlan;
    const days = Utils.getDateRange(lp.startDate, lp.endDate);
    const today = Utils.todayKey();
    const allTasks = Store.getTasks();
    const freeSet = new Set(lp.freeDays || []);

    if (!selectedDate || !days.includes(selectedDate)) {
      selectedDate = days.includes(today) ? today : days[0] || today;
    }

    const dayTasksMap = {};
    days.forEach((d) => {
      dayTasksMap[d] = allTasks.filter((t) => t.plannedDate === d);
    });

    const getDayLoad = (dateKey) => {
      const list = dayTasksMap[dateKey] || [];
      const active = list.filter((t) => t.status !== 'completed');
      const totalMins = active.reduce((acc, t) => acc + (Number(t.duration) || 35), 0);
      const isFree = freeSet.has(dateKey);
      const isHeavy = active.length >= 5 || totalMins >= 270;
      return { count: list.length, activeCount: active.length, totalMins, isFree, isHeavy };
    };

    const selTasks = dayTasksMap[selectedDate] || [];
    const selLoad = getDayLoad(selectedDate);
    const selBig3Count = selTasks.filter((t) => t.isBig3).length;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Plan My Leave</h1>
          <p class="page-subtitle">Shape your break intentionally — spread goals gently, protect free days, and avoid overloading any single day.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <span class="pill pill-neutral">${days.length} days total</span>
          <span class="pill" style="background:var(--sage-soft);color:var(--sage-deep);">${freeSet.size} free ${freeSet.size === 1 ? 'day' : 'days'}</span>
          <span class="pill" style="background:var(--lavender-soft);color:var(--lavender-deep);">${(lp.goals || []).length} goals</span>
        </div>
      </div>

      <!-- Leave Range Setup -->
      <section class="card leave-setup-bar">
        <div class="field ls-title">
          <label class="field-label" for="lp-title">Leave title</label>
          <input class="input" id="lp-title" type="text" value="${Utils.escapeHtml(lp.title || 'My College Break')}" placeholder="e.g. Winter Semester Break" />
        </div>
        <div class="field">
          <label class="field-label" for="lp-start">Start date</label>
          <input class="input" id="lp-start" type="date" value="${Utils.escapeHtml(lp.startDate)}" />
        </div>
        <div class="field">
          <label class="field-label" for="lp-end">End date</label>
          <input class="input" id="lp-end" type="date" value="${Utils.escapeHtml(lp.endDate)}" />
        </div>
        <button class="btn btn-primary ls-meta" type="button" id="lp-save-range">Update Calendar</button>
      </section>

      <!-- Main Goals for the Leave -->
      <section class="card" style="margin-bottom:20px;">
        <div class="card-header" style="margin-bottom:10px;">
          <div>
            <h2 class="card-title">Main Goals for This Leave</h2>
            <p class="card-subtitle">Drag a goal onto any day below, or click “Place on selected day” to spread your goals gently across the break.</p>
          </div>
          <button class="btn btn-soft btn-sm" type="button" id="lp-add-goal-btn">+ Add Goal</button>
        </div>

        ${lp.goals && lp.goals.length
          ? `<div class="leave-goals-grid" id="lp-goals-list">
              ${lp.goals
                .map((g) => {
                  const sw = Store.getCategoryStyle(g.categoryId);
                  const pct = Math.min(100, Math.round((g.currentCount / Math.max(1, g.targetCount)) * 100));
                  return `
                    <div class="leave-goal-card" draggable="true" data-goal-id="${g.id}">
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                        <span class="pill" style="background:${sw.bg};color:${sw.text};font-size:0.71rem;">${Utils.escapeHtml(Store.getCategory(g.categoryId)?.name || '')}</span>
                        <button class="btn btn-ghost btn-sm" type="button" data-del-goal="${g.id}" style="padding:2px 6px;color:var(--ink-muted);" title="Remove goal">×</button>
                      </div>
                      <div style="font-weight:600;font-size:0.9rem;${g.done ? 'text-decoration:line-through;color:var(--ink-muted);' : ''}">${Utils.escapeHtml(g.title)}</div>
                      <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width:${pct}%;background:${sw.color};"></div>
                      </div>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:0.76rem;color:var(--ink-muted);">
                        <span>${g.currentCount} / ${g.targetCount} milestones</span>
                        <div style="display:flex;gap:4px;">
                          <button class="btn btn-soft btn-sm" type="button" data-goal-step="${g.id}" data-delta="-1" style="padding:2px 7px;">−</button>
                          <button class="btn btn-soft btn-sm" type="button" data-goal-step="${g.id}" data-delta="1" style="padding:2px 7px;">+</button>
                        </div>
                      </div>
                      <button class="btn btn-ghost btn-sm" type="button" data-place-goal="${g.id}" style="justify-content:flex-start;padding:5px 8px;color:var(--lavender-deep);background:var(--lavender-soft);">
                        + Plan a session on ${Utils.escapeHtml(Utils.formatShortDate(selectedDate))}
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : `<div class="card-subtle" style="text-align:center;font-size:0.86rem;color:var(--ink-muted);">
              No leave goals yet. Add 2–4 gentle goals (like DSA practice, a Spring Boot project, reading a novel, or resting well).
            </div>`}
      </section>

      <!-- Auto-Generated Calendar + Day-by-Day Planner -->
      <div class="leave-workspace">
        <!-- Generated Calendar Grid -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Leave Calendar</h2>
              <p class="card-subtitle">Click a day to plan it, or drag tasks and goals directly onto any date tile.</p>
            </div>
          </div>

          ${days.length
            ? `<div class="leave-calendar-grid" id="lp-calendar-grid">
                ${days
                  .map((dateKey, idx) => {
                    const dObj = Utils.parseDateKey(dateKey);
                    const tasks = dayTasksMap[dateKey] || [];
                    const load = getDayLoad(dateKey);
                    const isSelected = dateKey === selectedDate;
                    const isToday = dateKey === today;
                    const monthShort = dObj.toLocaleDateString(undefined, { month: 'short' });
                    return `
                      <div class="leave-day-tile ${isSelected ? 'selected' : ''} ${load.isFree ? 'is-free' : ''} ${load.isHeavy ? 'is-heavy' : ''}" data-day-tile="${dateKey}">
                        <div class="leave-day-top">
                          <div>
                            <span class="leave-day-num">${dObj.getDate()}</span>
                            <span style="font-size:0.74rem;color:var(--ink-muted);margin-left:3px;">${monthShort}</span>
                          </div>
                          <span class="leave-day-wd">${Utils.formatWeekdayShort(dateKey)}${isToday ? ' · Now' : ''}</span>
                        </div>

                        <div class="leave-day-chips">
                          ${load.isFree
                            ? '<div class="leave-mini-task" style="background:rgba(124,154,132,0.2);color:var(--sage-deep);">🌿 Free Day</div>'
                            : ''}
                          ${tasks
                            .slice(0, 3)
                            .map((t) => {
                              const sw = Store.getCategoryStyle(t.categoryId);
                              return `<div class="leave-mini-task" style="background:${sw.bg};color:${sw.text};${t.status === 'completed' ? 'opacity:0.55;text-decoration:line-through;' : ''}">${t.isBig3 ? '★ ' : ''}${Utils.escapeHtml(t.title)}</div>`;
                            })
                            .join('')}
                          ${tasks.length > 3 ? `<div style="font-size:0.7rem;color:var(--ink-muted);">+${tasks.length - 3} more</div>` : ''}
                        </div>

                        <div class="load-pill ${load.isFree ? 'free' : load.isHeavy ? 'heavy' : ''}">
                          ${load.isFree
                            ? 'Protected rest'
                            : load.isHeavy
                              ? `Full day (${load.activeCount}) · lighten?`
                              : tasks.length
                                ? `Day ${idx + 1} · ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`
                                : `Day ${idx + 1} · Open`}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : `<div class="empty-state">
                <div class="empty-state-title">Choose a valid leave range</div>
                <div class="empty-state-desc">Make sure your end date is on or after your start date.</div>
              </div>`}
        </section>

        <!-- Day-by-Day Inspector -->
        <aside class="card" style="position:sticky;top:82px;">
          <div class="card-header" style="margin-bottom:12px;">
            <div>
              <h2 class="card-title">${Utils.escapeHtml(Utils.formatShortDate(selectedDate))}</h2>
              <p class="card-subtitle">${Utils.escapeHtml(Utils.formatFullDate(selectedDate))}</p>
            </div>
            <button class="btn ${selLoad.isFree ? 'btn-sage' : 'btn-soft'} btn-sm" type="button" id="lp-toggle-free">
              ${selLoad.isFree ? '🌿 Free Day' : 'Mark Free Day'}
            </button>
          </div>

          ${selLoad.isFree
            ? `<div class="card-subtle" style="background:var(--sage-soft);color:var(--sage-deep);font-size:0.84rem;margin-bottom:14px;">
                This day is protected for rest, wandering, and doing whatever feels good. No pressure to plan work here.
              </div>`
            : ''}

          ${selLoad.isHeavy
            ? `<div class="card-subtle" style="background:var(--rose-soft);color:var(--rose-deep);font-size:0.84rem;margin-bottom:14px;">
                Gentle check-in: this day looks a bit full (${selLoad.activeCount} active tasks, ~${Utils.formatDuration(selLoad.totalMins)}). Consider dragging a task to a lighter day so you keep breathing room.
              </div>`
            : ''}

          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:0.8rem;color:var(--ink-muted);">
            <span>Daily priorities: <strong>${selBig3Count}/3 Big 3</strong></span>
            <button class="btn btn-ghost btn-sm" type="button" id="lp-add-day-task">+ Detailed task</button>
          </div>

          <div id="lp-day-tasks" style="display:flex;flex-direction:column;gap:9px;margin-bottom:14px;">
            ${selTasks.length
              ? selTasks
                  .map((t) => {
                    return `
                      <div>
                        ${UI.renderTaskRow(t, { showDate: false, draggable: true })}
                        <div style="display:flex;align-items:center;gap:6px;margin-top:4px;padding-left:6px;font-size:0.75rem;color:var(--ink-muted);">
                          <span>Move to:</span>
                          <select class="select" data-move-task-date="${t.id}" style="width:auto;padding:3px 8px;font-size:0.75rem;border-radius:8px;">
                            ${days
                              .map(
                                (d) => `<option value="${d}" ${d === t.plannedDate ? 'selected' : ''}>${Utils.escapeHtml(Utils.formatShortDate(d))} (${Utils.formatWeekdayShort(d)})</option>`
                              )
                              .join('')}
                            <option value="">Backlog (unscheduled)</option>
                          </select>
                        </div>
                      </div>
                    `;
                  })
                  .join('')
              : `<div class="card-subtle" style="text-align:center;font-size:0.84rem;color:var(--ink-muted);">
                  Nothing planned on this day yet.
                </div>`}
          </div>

          <form class="quick-add-form" id="lp-day-quick-add" style="margin-top:0;">
            <input class="input" id="lp-day-quick-input" type="text" placeholder="Add a task to ${Utils.escapeHtml(Utils.formatShortDate(selectedDate))}..." />
            <button class="btn btn-primary btn-sm" type="submit">Add</button>
          </form>
        </aside>
      </div>
    `;

    // Save leave range
    container.querySelector('#lp-save-range').addEventListener('click', () => {
      const title = container.querySelector('#lp-title').value.trim() || 'My College Break';
      const startDate = container.querySelector('#lp-start').value;
      const endDate = container.querySelector('#lp-end').value;
      if (!startDate || !endDate || startDate > endDate) {
        Toast.show('Please pick an end date on or after the start date.');
        return;
      }
      Store.updateLeavePlan({ title, startDate, endDate });
      Toast.show('Leave calendar updated.', 'soft-sage');
    });

    // Add goal modal
    container.querySelector('#lp-add-goal-btn').addEventListener('click', () => {
      const cats = Store.getState().categories;
      Modal.open(
        `
          <div class="modal-header">
            <h2 class="modal-title">Add a Leave Goal</h2>
            <button class="btn btn-ghost btn-icon" type="button" data-close-modal>×</button>
          </div>
          <form id="add-goal-form" class="modal-body">
            <div class="field">
              <label class="field-label" for="ag-title">What would you love to achieve or enjoy during this leave?</label>
              <input class="input" id="ag-title" type="text" required placeholder="e.g. Finish 15 NeetCode problems or Build Spring Boot backend" />
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label class="field-label" for="ag-cat">Category</label>
                <select class="select" id="ag-cat">
                  ${cats.map((c) => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="ag-target">Milestones / sessions</label>
                <input class="input" id="ag-target" type="number" min="1" max="100" value="5" />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-soft" type="button" data-close-modal>Cancel</button>
              <button class="btn btn-primary" type="submit">Add Goal</button>
            </div>
          </form>
        `,
        (panel) => {
          panel.querySelector('#add-goal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const title = panel.querySelector('#ag-title').value.trim();
            if (!title) return;
            Store.addLeaveGoal({
              title,
              categoryId: panel.querySelector('#ag-cat').value,
              targetCount: Number(panel.querySelector('#ag-target').value) || 1
            });
            Toast.show('Leave goal added.', 'soft-sage');
            Modal.close();
          });
          panel.querySelector('#ag-title').focus();
        }
      );
    });

    // Goal card actions & drag start
    const goalsList = container.querySelector('#lp-goals-list');
    if (goalsList) {
      goalsList.addEventListener('click', (e) => {
        const del = e.target.closest('[data-del-goal]');
        if (del) {
          Store.deleteLeaveGoal(del.dataset.delGoal);
          Toast.show('Goal removed.');
          return;
        }
        const step = e.target.closest('[data-goal-step]');
        if (step) {
          const g = lp.goals.find((item) => item.id === step.dataset.goalStep);
          if (g) Store.updateLeaveGoal(g.id, { currentCount: g.currentCount + Number(step.dataset.delta) });
          return;
        }
        const place = e.target.closest('[data-place-goal]');
        if (place) {
          const g = lp.goals.find((item) => item.id === place.dataset.placeGoal);
          if (g) {
            Modal.openTaskModal({
              prefillTitle: `Work on: ${g.title}`,
              categoryId: g.categoryId,
              plannedDate: selectedDate,
              leaveGoalId: g.id
            });
          }
        }
      });

      goalsList.addEventListener('dragstart', (e) => {
        const card = e.target.closest('[data-goal-id]');
        if (!card) return;
        e.dataTransfer.setData('application/x-lifeos-goal', card.dataset.goalId);
        e.dataTransfer.effectAllowed = 'copy';
      });
    }

    // Calendar tile select + drop target for tasks & goals
    const calGrid = container.querySelector('#lp-calendar-grid');
    if (calGrid) {
      calGrid.addEventListener('click', (e) => {
        const tile = e.target.closest('[data-day-tile]');
        if (!tile) return;
        selectedDate = tile.dataset.dayTile;
        renderLeave(container);
      });

      calGrid.addEventListener('dragover', (e) => {
        const tile = e.target.closest('[data-day-tile]');
        if (!tile) return;
        e.preventDefault();
        calGrid.querySelectorAll('.drop-target').forEach((el) => el.classList.remove('drop-target'));
        tile.classList.add('drop-target');
      });

      calGrid.addEventListener('dragleave', (e) => {
        const tile = e.target.closest('[data-day-tile]');
        if (tile) tile.classList.remove('drop-target');
      });

      calGrid.addEventListener('drop', (e) => {
        const tile = e.target.closest('[data-day-tile]');
        if (!tile) return;
        e.preventDefault();
        tile.classList.remove('drop-target');
        const targetDate = tile.dataset.dayTile;

        const goalId = e.dataTransfer.getData('application/x-lifeos-goal');
        if (goalId) {
          const g = lp.goals.find((item) => item.id === goalId);
          if (g) {
            if (freeSet.has(targetDate)) {
              Toast.show('Heads up: that day is a Free Day — added gently anyway.', 'soft-lavender');
            }
            Store.addTask({
              title: `Session: ${g.title}`,
              categoryId: g.categoryId,
              plannedDate: targetDate,
              leaveGoalId: g.id
            });
            selectedDate = targetDate;
            Toast.show(`Placed on ${Utils.formatShortDate(targetDate)}.`, 'soft-sage');
          }
          return;
        }

        const taskId = e.dataTransfer.getData('text/plain');
        if (taskId) {
          const existing = Store.getState().tasks.find((t) => t.id === taskId);
          if (existing && existing.plannedDate !== targetDate) {
            Store.updateTask(taskId, { plannedDate: targetDate, isBig3: false });
            selectedDate = targetDate;
            Toast.show(`Moved task to ${Utils.formatShortDate(targetDate)}.`, 'soft-sage');
          }
        }
      });
    }

    // Day panel controls
    container.querySelector('#lp-toggle-free').addEventListener('click', () => {
      const nowFree = Store.toggleFreeDay(selectedDate);
      Toast.show(nowFree ? 'Marked as a protected Free Day 🌿' : 'Removed Free Day label.', 'soft-sage');
    });

    container.querySelector('#lp-add-day-task').addEventListener('click', () => {
      Modal.openTaskModal({ plannedDate: selectedDate });
    });

    container.querySelector('#lp-day-quick-add').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#lp-day-quick-input');
      const title = input.value.trim();
      if (!title) return;
      if (freeSet.has(selectedDate)) {
        Toast.show('Reminder: this is a Free Day — keep it gentle!', 'soft-lavender');
      }
      Store.addTask({ title, plannedDate: selectedDate });
      Toast.show(`Added to ${Utils.formatShortDate(selectedDate)}.`, 'soft-sage');
    });

    // Move task date dropdowns
    container.querySelectorAll('[data-move-task-date]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const newDate = sel.value;
        Store.updateTask(sel.dataset.moveTaskDate, { plannedDate: newDate, isBig3: false });
        Toast.show(newDate ? `Moved to ${Utils.formatShortDate(newDate)}.` : 'Moved to unscheduled backlog.');
      });
    });

    // Task actions & drag from day panel
    const dayTasksHost = container.querySelector('#lp-day-tasks');
    UI.bindTaskListEvents(dayTasksHost, { draggable: true });
  }

  LifeOS.Views.leave = renderLeave;
})(window.LifeOS);

