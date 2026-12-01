/* ==========================================================================
   My Little Life OS — Dashboard ("My Space")
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  function renderDashboard(container) {
    const { Store, Utils, UI, Modal, Toast } = LifeOS;
    const state = Store.getState();
    const today = Utils.todayKey();
    const allTasks = Store.getTasks();
    const todayTasks = allTasks.filter((t) => t.plannedDate === today);
    const big3 = todayTasks.filter((t) => t.isBig3).slice(0, 3);
    const otherToday = todayTasks.filter((t) => !t.isBig3);
    const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
    const remainingToday = todayTasks.length - completedToday;
    const pct = todayTasks.length ? Math.round((completedToday / todayTasks.length) * 100) : 0;

    const unfinished = Store.getUnfinishedTasks();
    const upcoming = allTasks
      .filter((t) => t.status !== 'completed' && t.plannedDate && t.plannedDate > today)
      .sort((a, b) => (a.plannedDate > b.plannedDate ? 1 : -1))
      .slice(0, 5);

    const isFreeToday = (state.leavePlan.freeDays || []).includes(today);

    // Something for myself
    const allRelax = [
      ...Utils.RELAXATION_PROMPTS,
      ...(state.settings.customRelaxIdeas || []).map((title, i) => ({ id: `custom_${i}`, title, tag: 'My pick' }))
    ];
    const relaxIdx = (state.settings.relaxIndex || 0) % allRelax.length;
    const relaxItem = allRelax[relaxIdx];
    const relaxDoneToday = Boolean(state.settings.relaxationDoneDates?.[today]);

    // SVG ring geometry
    const r = 38;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ - (pct / 100) * circ;

    container.innerHTML = `
      <section class="hero-greeting">
        <div>
          <div class="hero-date-pill">
            <span>🌿</span>
            <span>${Utils.escapeHtml(Utils.formatFullDate(today))}</span>
            ${isFreeToday ? '<span class="pill" style="background:var(--sage-soft);color:var(--sage-deep);margin-left:4px;">Free Day</span>' : ''}
          </div>
          <h1 class="page-title">${Utils.escapeHtml(Utils.getGreeting(state.settings.userName))}</h1>
          <p class="hero-message">“${Utils.escapeHtml(Utils.getDailyMessage(today))}”</p>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${unfinished.length
            ? `<button class="btn btn-soft btn-sm" type="button" data-nav="unfinished">
                <span>Unfinished Business</span>
                <span class="pill pill-priority-high">${unfinished.length}</span>
              </button>`
            : ''}
          <button class="btn btn-soft btn-sm" type="button" data-nav="leave">Plan My Leave</button>
          <button class="btn btn-soft btn-sm" type="button" data-nav="memories">Write Today's Memory</button>
        </div>
      </section>

      ${allTasks.length === 0
        ? `<div class="card welcome-starter">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
              <div>
                <h2 class="card-title" style="color:var(--lavender-deep);">Welcome to your private space</h2>
                <p style="font-size:0.88rem;color:var(--ink-secondary);margin-top:4px;max-width:560px;">
                  Your personal categories are already set up. Start adding your own tasks and leave dates, or load optional sample demo data to explore how everything fits together.
                </p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" type="button" id="dash-start-task">Add First Task</button>
                <button class="btn btn-lavender btn-sm" type="button" id="dash-load-demo">Try Optional Sample Data</button>
              </div>
            </div>
          </div>`
        : ''}

      <div class="dashboard-grid">
        <!-- Left Main Column -->
        <div class="dashboard-col">
          <!-- Today's Big 3 -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today's Big 3</h2>
                <p class="card-subtitle">Only three main priorities — keep today focused and humane.</p>
              </div>
              <span class="pill pill-neutral">${big3.length} / 3 chosen</span>
            </div>

            <div class="big3-list" id="dash-big3-list">
              ${big3.map((t) => UI.renderTaskRow(t, { showDate: false, showSubtasks: true })).join('')}
              ${Array.from({ length: Math.max(0, 3 - big3.length) })
                .map(
                  (_, i) => `
                  <button class="big3-empty-slot" type="button" data-add-big3="true">
                    <span>Priority #${big3.length + i + 1} — Click to set a main focus for today</span>
                    <span>+ Set</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </section>

          <!-- Today's Rest of the Plan -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today's Gentle List</h2>
                <p class="card-subtitle">${isFreeToday ? 'Today is marked as a Free Day — keep things super light.' : 'Everything else planned for today.'}</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-nav="tasks">All tasks →</button>
            </div>

            <div id="dash-today-list" style="display:flex;flex-direction:column;gap:9px;">
              ${otherToday.length
                ? otherToday.map((t) => UI.renderTaskRow(t, { showDate: false, showSubtasks: false })).join('')
                : `<div class="card-subtle" style="text-align:center;color:var(--ink-muted);font-size:0.86rem;">
                    ${todayTasks.length ? 'No extra tasks beyond your Big 3 today. Plenty of breathing room.' : 'Nothing scheduled for today yet. Add one gentle thing below.'}
                  </div>`}
            </div>

            <form class="quick-add-form" id="dash-quick-add">
              <input class="input" type="text" id="dash-quick-input" placeholder="Quick add a task for today..." />
              <button class="btn btn-primary" type="submit">Add</button>
            </form>
          </section>
        </div>

        <!-- Right Side Column -->
        <div class="dashboard-col">
          <!-- Visual Progress Indicator -->
          <section class="card progress-summary-card">
            <div class="ring-wrap" aria-label="Today's progress ${pct}%">
              <svg width="92" height="92" viewBox="0 0 92 92">
                <circle cx="46" cy="46" r="${r}" fill="none" stroke="var(--bg-hover)" stroke-width="8" />
                <circle cx="46" cy="46" r="${r}" fill="none" stroke="var(--sage)" stroke-width="8"
                  stroke-linecap="round"
                  stroke-dasharray="${circ}"
                  stroke-dashoffset="${dashOffset}"
                  style="transition: stroke-dashoffset 450ms ease;" />
              </svg>
              <div class="ring-center">
                <span class="ring-pct">${pct}%</span>
                <span class="ring-label">today</span>
              </div>
            </div>

            <div class="stat-mini-grid">
              <div class="stat-mini">
                <div class="stat-mini-num" style="color:var(--sage-deep);">${completedToday}</div>
                <div class="stat-mini-label">Completed</div>
              </div>
              <div class="stat-mini">
                <div class="stat-mini-num">${remainingToday}</div>
                <div class="stat-mini-label">Remaining</div>
              </div>
              <div class="stat-mini" style="grid-column:span 2;">
                <div style="font-size:0.8rem;color:var(--ink-secondary);">
                  ${completedToday > 0 && remainingToday === 0
                    ? 'Everything planned for today is wrapped up. Enjoy your free time.'
                    : completedToday > 0
                      ? 'Nice quiet momentum today. Go at your own pace.'
                      : 'Start with just one small thing whenever you feel ready.'}
                </div>
              </div>
            </div>
          </section>

          <!-- Something for Myself -->
          <section class="card self-care-card">
            <div class="card-header" style="margin-bottom:6px;">
              <div>
                <h2 class="card-title">Something for myself</h2>
                <p class="card-subtitle" style="color:var(--rose-deep);opacity:0.85;">${Utils.escapeHtml(relaxItem.tag)} · relaxation matters too</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" id="shuffle-relax-btn" title="Show another idea" style="color:var(--rose-deep);">↻ Another</button>
            </div>

            <p class="self-care-prompt">${Utils.escapeHtml(relaxItem.title)}</p>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <button class="btn ${relaxDoneToday ? 'btn-sage' : 'btn-primary'} btn-sm" type="button" id="toggle-relax-done">
                ${relaxDoneToday ? '✓ Took time for myself today' : 'Mark as enjoyed today'}
              </button>
              <button class="btn btn-ghost btn-sm" type="button" id="add-relax-idea-btn" style="color:var(--rose-deep);">+ Add my own</button>
            </div>
          </section>

          <!-- Upcoming Activities -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Coming Up Next</h2>
                <p class="card-subtitle">A gentle look ahead so nothing surprises you.</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-nav="schedule">Schedule →</button>
            </div>

            ${upcoming.length
              ? upcoming
                  .map((t) => {
                    const sw = Store.getCategoryStyle(t.categoryId);
                    return `
                      <div class="upcoming-item">
                        <div style="min-width:0;">
                          <div style="font-size:0.88rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${Utils.escapeHtml(t.title)}</div>
                          <div style="font-size:0.76rem;color:var(--ink-muted);margin-top:2px;">
                            ${Utils.escapeHtml(Utils.formatShortDate(t.plannedDate))}${t.startTime ? ` · ${Utils.formatTime(t.startTime)}` : ''}
                          </div>
                        </div>
                        <span class="pill-dot" style="background:${sw.color};width:9px;height:9px;"></span>
                      </div>
                    `;
                  })
                  .join('')
              : `<div class="card-subtle" style="text-align:center;font-size:0.85rem;color:var(--ink-muted);">
                  Your upcoming days are open. Visit <strong>Plan My Leave</strong> to sketch out your break.
                </div>`}
          </section>
        </div>
      </div>
    `;

    // Wire task interactions
    UI.bindTaskListEvents(container.querySelector('#dash-big3-list'));
    UI.bindTaskListEvents(container.querySelector('#dash-today-list'));

    // Big 3 empty slots -> open task modal pre-checked as Big 3 for today
    container.querySelectorAll('[data-add-big3]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Modal.openTaskModal({ plannedDate: today, isBig3: true });
      });
    });

    // Quick add for today
    const quickForm = container.querySelector('#dash-quick-add');
    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#dash-quick-input');
      const title = input.value.trim();
      if (!title) return;
      Store.addTask({ title, plannedDate: today });
      Toast.show('Added to today.', 'soft-sage');
    });

    // Starter buttons if empty
    const startTaskBtn = container.querySelector('#dash-start-task');
    if (startTaskBtn) {
      startTaskBtn.addEventListener('click', () => Modal.openTaskModal({ plannedDate: today, isBig3: true }));
    }
    const loadDemoBtn = container.querySelector('#dash-load-demo');
    if (loadDemoBtn) {
      loadDemoBtn.addEventListener('click', () => {
        Store.loadDemoData();
        Toast.show('Sample leave plan loaded — clear it anytime from My Setup.', 'soft-lavender');
      });
    }

    // Something for myself actions
    container.querySelector('#shuffle-relax-btn').addEventListener('click', () => {
      Store.updateSettings({ relaxIndex: (relaxIdx + 1) % allRelax.length });
    });

    container.querySelector('#toggle-relax-done').addEventListener('click', (e) => {
      const map = { ...(state.settings.relaxationDoneDates || {}) };
      if (map[today]) {
        delete map[today];
      } else {
        map[today] = true;
        Toast.celebrate(e.currentTarget);
        Toast.show('Glad you made room to recharge today.', 'soft-sage');
      }
      Store.updateSettings({ relaxationDoneDates: map });
    });

    container.querySelector('#add-relax-idea-btn').addEventListener('click', () => {
      Modal.open(
        `
          <div class="modal-header">
            <h2 class="modal-title">Add a Personal Relaxation Idea</h2>
            <button class="btn btn-ghost btn-icon" type="button" data-close-modal>×</button>
          </div>
          <form id="custom-relax-form" class="modal-body">
            <div class="field">
              <label class="field-label" for="relax-idea-text">What helps you genuinely unwind?</label>
              <input class="input" id="relax-idea-text" type="text" required placeholder="e.g. Watch a cozy anime episode with hot chocolate" />
            </div>
            <div class="modal-footer">
              <button class="btn btn-soft" type="button" data-close-modal>Cancel</button>
              <button class="btn btn-primary" type="submit">Save Idea</button>
            </div>
          </form>
        `,
        (panel) => {
          panel.querySelector('#custom-relax-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = panel.querySelector('#relax-idea-text').value.trim();
            if (!val) return;
            const list = [...(Store.getState().settings.customRelaxIdeas || []), val];
            Store.updateSettings({
              customRelaxIdeas: list,
              relaxIndex: Utils.RELAXATION_PROMPTS.length + list.length - 1
            });
            Toast.show('Added to your relaxation list.', 'soft-sage');
            Modal.close();
          });
          panel.querySelector('#relax-idea-text').focus();
        }
      );
    });

    // Inline route buttons
    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (LifeOS.App && LifeOS.App.navigate) LifeOS.App.navigate(btn.dataset.nav);
      });
    });
  }

  LifeOS.Views.dashboard = renderDashboard;
})(window.LifeOS);
