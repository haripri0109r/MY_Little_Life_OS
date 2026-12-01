/* ==========================================================================
   My Little Life OS — Progress & Insights (Gentle, Non-Judgmental)
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  function renderInsights(container) {
    const { Store, Utils, Toast } = LifeOS;
    const state = Store.getState();
    const today = Utils.todayKey();
    const allTasks = Store.getTasks();
    const completedTasks = allTasks.filter((t) => t.status === 'completed');

    // Last 7 days array (oldest -> today)
    const last7 = Array.from({ length: 7 }, (_, i) => Utils.addDays(today, i - 6));

    // Weekly completed counts
    const weeklyCounts = last7.map((d) => ({
      date: d,
      label: Utils.formatWeekdayShort(d),
      count: completedTasks.filter((t) => (t.completedAt || t.plannedDate) === d).length
    }));
    const maxWeekly = Math.max(3, ...weeklyCounts.map((w) => w.count));

    // Learning hours: completed tasks in Career/Academic/Personal with durations + manual learning logs
    const taskLearningMins = completedTasks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);
    const manualLearningMins = (state.learningLogs || []).reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);
    const totalLearningHrs = ((taskLearningMins + manualLearningMins) / 60).toFixed(1);

    // DSA solved
    const dsaLogs = state.dsaLogs || [];
    const dsaCount = dsaLogs.length;

    // Goals achieved
    const goals = state.leavePlan.goals || [];
    const achievedGoals = goals.filter((g) => g.done || g.currentCount >= g.targetCount).length;

    // Habit consistency across last 7 days
    const habits = state.habits || [];
    const totalPossibleHabits = habits.length * 7;
    const totalCheckedHabits = habits.reduce(
      (sum, h) => sum + last7.filter((d) => h.logs && h.logs[d]).length,
      0
    );
    const habitPct = totalPossibleHabits ? Math.round((totalCheckedHabits / totalPossibleHabits) * 100) : 0;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Progress &amp; Insights</h1>
          <p class="page-subtitle">A gentle reflection of where your curiosity and care went — never a scorecard of your worth.</p>
        </div>
      </div>

      <!-- Soft KPI Summary -->
      <section class="insights-kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tasks Completed</div>
          <div class="kpi-value" style="color:var(--sage-deep);">${completedTasks.length}</div>
          <div class="kpi-note">Across all your personal areas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">DSA Problems Solved</div>
          <div class="kpi-value" style="color:var(--lavender-deep);">${dsaCount}</div>
          <div class="kpi-note">LeetCode / NeetCode 150 pace</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Learning Hours</div>
          <div class="kpi-value" style="color:var(--mist-deep);">${totalLearningHrs}h</div>
          <div class="kpi-note">Tasks + focused study sessions</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Leave Goals Achieved</div>
          <div class="kpi-value" style="color:var(--sand-deep);">${achievedGoals} <span style="font-size:1rem;color:var(--ink-muted);">/ ${goals.length}</span></div>
          <div class="kpi-note">${habitPct}% gentle habit rhythm this week</div>
        </div>
      </section>

      <!-- Simple Charts Row -->
      <div class="insights-two-col">
        <!-- Weekly Rhythm Chart -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Weekly Rhythm</h2>
              <p class="card-subtitle">Completed tasks over the past 7 days. Quiet days are completely okay.</p>
            </div>
          </div>

          <div class="bar-chart">
            ${weeklyCounts
              .map((w) => {
                const hPct = w.count ? Math.max(12, Math.round((w.count / maxWeekly) * 100)) : 5;
                return `
                  <div class="bar-col">
                    <span class="bar-count">${w.count || ''}</span>
                    <div class="bar-track" title="${w.date}: ${w.count} completed">
                      <div class="bar-fill ${w.date === today ? 'today' : ''}" style="height:${hPct}%;opacity:${w.count ? 1 : 0.25};"></div>
                    </div>
                    <span class="bar-day">${w.label}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- Category-Wise Progress -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Category-Wise Progress</h2>
              <p class="card-subtitle">How your completed tasks spread across your personal areas.</p>
            </div>
          </div>

          <div>
            ${state.categories
              .map((cat) => {
                const sw = Store.getSwatch(cat.swatch);
                const catAll = allTasks.filter((t) => t.categoryId === cat.id);
                const catDone = catAll.filter((t) => t.status === 'completed');
                const pct = catAll.length ? Math.round((catDone.length / catAll.length) * 100) : 0;
                return `
                  <div class="cat-bar-row">
                    <div class="cat-bar-meta">
                      <span style="display:flex;align-items:center;gap:7px;font-weight:500;">
                        <span class="pill-dot" style="background:${sw.color};"></span>
                        ${Utils.escapeHtml(cat.name)}
                      </span>
                      <span style="color:var(--ink-muted);font-size:0.8rem;">${catDone.length} done${catAll.length ? ` of ${catAll.length}` : ''}</span>
                    </div>
                    <div class="cat-bar-track">
                      <div class="cat-bar-fill" style="width:${pct}%;background:${sw.color};"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>

      <!-- Habit Consistency -->
      <section class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Gentle Habit Rhythm</h2>
            <p class="card-subtitle">Tap any day you showed up. Missed days stay calm and neutral — no broken-streak guilt.</p>
          </div>
        </div>

        <div class="habit-head-row">
          <div style="text-align:left;">Habit</div>
          ${last7.map((d) => `<div>${Utils.formatWeekdayShort(d)}</div>`).join('')}
          <div></div>
        </div>

        <div class="habit-table" id="insights-habits-list">
          ${habits
            .map(
              (h) => `
              <div class="habit-row">
                <div style="font-size:0.87rem;font-weight:500;">${Utils.escapeHtml(h.name)}</div>
                ${last7
                  .map((d) => {
                    const checked = Boolean(h.logs && h.logs[d]);
                    return `
                      <button type="button" class="habit-dot-btn ${checked ? 'done' : ''}" data-habit-toggle="${h.id}" data-habit-date="${d}" title="${h.name} on ${d}">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>
                      </button>
                    `;
                  })
                  .join('')}
                <button type="button" class="btn btn-ghost btn-sm" data-habit-del="${h.id}" style="padding:2px 6px;color:var(--ink-muted);" title="Remove habit">×</button>
              </div>
            `
            )
            .join('')}
        </div>

        <form id="add-habit-form" style="display:flex;gap:8px;margin-top:14px;max-width:440px;">
          <input class="input" id="new-habit-input" type="text" placeholder="Add a gentle daily habit (e.g. Drink water, Journal)..." />
          <button class="btn btn-soft" type="submit">Add</button>
        </form>
      </section>

      <!-- DSA Tracker & Learning Hours Log -->
      <div class="insights-two-col">
        <!-- DSA Problems Log -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">DSA Practice Log</h2>
              <p class="card-subtitle">Track LeetCode &amp; NeetCode 150 problems at a steady pace.</p>
            </div>
            <span class="pill" style="background:var(--lavender-soft);color:var(--lavender-deep);">${dsaCount} solved</span>
          </div>

          <form id="add-dsa-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
            <input class="input" id="dsa-title" type="text" placeholder="Problem name (e.g. 3Sum)" required style="grid-column:span 2;" />
            <input class="input" id="dsa-topic" type="text" placeholder="Topic (e.g. Two Pointers)" />
            <select class="select" id="dsa-platform">
              <option value="NeetCode 150">NeetCode 150</option>
              <option value="LeetCode">LeetCode</option>
              <option value="Other">Other</option>
            </select>
            <select class="select" id="dsa-diff">
              <option value="Easy">Easy</option>
              <option value="Medium" selected>Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <button class="btn btn-lavender" type="submit">Log Solved Problem</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:7px;max-height:240px;overflow-y:auto;" id="dsa-log-list">
            ${dsaLogs.length
              ? dsaLogs
                  .slice(0, 12)
                  .map(
                    (d) => `
                    <div class="upcoming-item">
                      <div>
                        <div style="font-size:0.87rem;font-weight:500;">${Utils.escapeHtml(d.title)}</div>
                        <div style="font-size:0.75rem;color:var(--ink-muted);">${Utils.escapeHtml(d.platform || 'LeetCode')} · ${Utils.escapeHtml(d.topic)} · ${Utils.escapeHtml(d.difficulty)} · ${Utils.formatShortDate(d.date)}</div>
                      </div>
                      <button class="btn btn-ghost btn-sm" type="button" data-del-dsa="${d.id}" style="padding:2px 6px;color:var(--ink-muted);">×</button>
                    </div>
                  `
                  )
                  .join('')
              : `<div class="card-subtle" style="text-align:center;font-size:0.84rem;color:var(--ink-muted);">Log your first solved DSA problem above whenever you finish one.</div>`}
          </div>
        </section>

        <!-- Learning Hours Log -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Learning Sessions</h2>
              <p class="card-subtitle">Log deep-dive study, NPTEL lectures, Spring Boot, or AI exploration.</p>
            </div>
            <span class="pill" style="background:var(--mist-soft);color:var(--mist-deep);">${totalLearningHrs} hrs</span>
          </div>

          <form id="add-learning-form" style="display:grid;grid-template-columns:1fr 90px auto;gap:8px;margin-bottom:14px;">
            <input class="input" id="ll-topic" type="text" placeholder="What did you explore or study?" required />
            <input class="input" id="ll-mins" type="number" min="5" max="480" step="5" value="45" title="Minutes" />
            <button class="btn btn-primary" type="submit">Log</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:7px;max-height:240px;overflow-y:auto;" id="learning-log-list">
            ${(state.learningLogs || []).length
              ? state.learningLogs
                  .slice(0, 12)
                  .map(
                    (l) => `
                    <div class="upcoming-item">
                      <div>
                        <div style="font-size:0.87rem;font-weight:500;">${Utils.escapeHtml(l.topic)}</div>
                        <div style="font-size:0.75rem;color:var(--ink-muted);">${Utils.formatDuration(l.minutes)} · ${Utils.formatShortDate(l.date)}</div>
                      </div>
                      <button class="btn btn-ghost btn-sm" type="button" data-del-ll="${l.id}" style="padding:2px 6px;color:var(--ink-muted);">×</button>
                    </div>
                  `
                  )
                  .join('')
              : `<div class="card-subtle" style="text-align:center;font-size:0.84rem;color:var(--ink-muted);">Completed tasks with estimated durations also count automatically toward your learning hours.</div>`}
          </div>
        </section>
      </div>
    `;

    // Habit events
    container.querySelector('#insights-habits-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-habit-toggle]');
      if (btn) {
        Store.toggleHabitDay(btn.dataset.habitToggle, btn.dataset.habitDate);
        return;
      }
      const del = e.target.closest('[data-habit-del]');
      if (del) {
        Store.deleteHabit(del.dataset.habitDel);
        Toast.show('Habit removed.');
      }
    });

    container.querySelector('#add-habit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#new-habit-input');
      if (!input.value.trim()) return;
      Store.addHabit(input.value.trim());
      Toast.show('Added gentle habit.', 'soft-sage');
    });

    // DSA form & delete
    container.querySelector('#add-dsa-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#dsa-title').value.trim();
      if (!title) return;
      Store.addDsaLog({
        title,
        topic: container.querySelector('#dsa-topic').value.trim() || 'DSA',
        platform: container.querySelector('#dsa-platform').value,
        difficulty: container.querySelector('#dsa-diff').value
      });
      Toast.show('DSA problem logged nicely!', 'soft-lavender');
    });

    container.querySelector('#dsa-log-list').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-dsa]');
      if (del) Store.deleteDsaLog(del.dataset.delDsa);
    });

    // Learning log form & delete
    container.querySelector('#add-learning-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const topic = container.querySelector('#ll-topic').value.trim();
      const minutes = Number(container.querySelector('#ll-mins').value) || 30;
      if (!topic) return;
      Store.addLearningLog({ topic, minutes });
      Toast.show(`Logged ${Utils.formatDuration(minutes)} of learning.`, 'soft-sage');
    });

    container.querySelector('#learning-log-list').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-ll]');
      if (del) Store.deleteLearningLog(del.dataset.delLl);
    });
  }

  LifeOS.Views.insights = renderInsights;
})(window.LifeOS);

