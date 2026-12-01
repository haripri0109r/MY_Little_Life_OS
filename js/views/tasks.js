/* ==========================================================================
   My Little Life OS — Smart Task Management View
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  const filterState = {
    categoryId: 'all',
    status: 'active',
    priority: 'all',
    query: '',
    groupByCategory: false
  };

  function renderTasks(container) {
    const { Store, Utils, UI, Modal, Toast } = LifeOS;
    const state = Store.getState();
    const cats = state.categories;
    const allTasks = Store.getTasks();
    const unfinished = Store.getUnfinishedTasks();

    const filtered = allTasks.filter((t) => {
      if (filterState.categoryId !== 'all' && t.categoryId !== filterState.categoryId) return false;
      if (filterState.status === 'active' && t.status === 'completed') return false;
      if (filterState.status !== 'all' && filterState.status !== 'active' && t.status !== filterState.status) return false;
      if (filterState.priority !== 'all' && t.priority !== filterState.priority) return false;
      if (filterState.query) {
        const q = filterState.query.toLowerCase();
        const hay = `${t.title} ${t.notes || ''} ${t.activity || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const renderListContent = () => {
      if (!filtered.length) {
        return `
          <div class="empty-state">
            <div class="empty-state-title">Quiet space here</div>
            <div class="empty-state-desc">
              No tasks match your current filters. Add one above or switch filters to see everything.
            </div>
            <button class="btn btn-primary btn-sm" type="button" id="tasks-empty-add">+ Create Task</button>
          </div>
        `;
      }

      if (!filterState.groupByCategory) {
        return `
          <p style="font-size:0.78rem;color:var(--ink-muted);margin-bottom:10px;">
            Tip: Drag and drop tasks gently to rearrange your order. Click the star to pin a day's Big 3.
          </p>
          <div class="tasks-list" id="tasks-draggable-list">
            ${filtered.map((t) => UI.renderTaskRow(t, { draggable: true, showSubtasks: true })).join('')}
          </div>
        `;
      }

      return cats
        .map((cat) => {
          const items = filtered.filter((t) => t.categoryId === cat.id);
          if (!items.length) return '';
          const sw = Store.getSwatch(cat.swatch);
          return `
            <div class="category-group-block">
              <div class="category-group-heading">
                <span class="pill-dot" style="background:${sw.color};width:10px;height:10px;"></span>
                <span>${Utils.escapeHtml(cat.name)}</span>
                <span class="pill pill-neutral">${items.length}</span>
              </div>
              <div class="tasks-list">
                ${items.map((t) => UI.renderTaskRow(t, { draggable: true, showSubtasks: true })).join('')}
              </div>
            </div>
          `;
        })
        .join('');
    };

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Smart Tasks</h1>
          <p class="page-subtitle">Organize by area, add optional times or subtasks, and rearrange freely — no forced deadlines.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${unfinished.length
            ? `<button class="btn btn-soft btn-sm" type="button" id="tasks-reschedule-unfinished">
                Reschedule ${unfinished.length} unfinished to today
              </button>`
            : ''}
          <button class="btn btn-soft btn-sm" type="button" id="tasks-manage-cats">Customize Categories</button>
          <button class="btn btn-primary btn-sm" type="button" id="tasks-detailed-add">+ Detailed Task</button>
        </div>
      </div>

      <!-- Quick Task Creation -->
      <form class="card quick-capture-card" id="tasks-quick-form">
        <input class="input qc-title" id="qc-title" type="text" placeholder="Quick capture a task (press Enter)..." required />
        <select class="select" id="qc-category">
          ${cats.map((c) => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('')}
        </select>
        <input class="input" id="qc-date" type="date" value="${Utils.todayKey()}" title="Planned date (clear for anytime)" />
        <select class="select" id="qc-priority">
          <option value="high">High</option>
          <option value="medium" selected>Medium</option>
          <option value="low">Low</option>
        </select>
        <button class="btn btn-primary qc-submit" type="submit">Add</button>
      </form>

      <!-- Category Chips -->
      <div class="chip-row" style="margin-bottom:14px;" id="tasks-cat-chips">
        <button class="chip ${filterState.categoryId === 'all' ? 'active' : ''}" type="button" data-cat="all">All areas</button>
        ${cats
          .map((c) => {
            const sw = Store.getSwatch(c.swatch);
            return `
              <button class="chip ${filterState.categoryId === c.id ? 'active' : ''}" type="button" data-cat="${c.id}">
                <span class="pill-dot" style="background:${sw.color};"></span>
                <span>${Utils.escapeHtml(c.name)}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      <!-- Secondary Filters & Search -->
      <div class="tasks-toolbar">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <select class="select" id="tf-status" style="width:auto;padding:7px 12px;font-size:0.84rem;">
            <option value="active" ${filterState.status === 'active' ? 'selected' : ''}>Active (Not done)</option>
            <option value="all" ${filterState.status === 'all' ? 'selected' : ''}>All statuses</option>
            <option value="not_started" ${filterState.status === 'not_started' ? 'selected' : ''}>Not started</option>
            <option value="in_progress" ${filterState.status === 'in_progress' ? 'selected' : ''}>In progress</option>
            <option value="completed" ${filterState.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>

          <select class="select" id="tf-priority" style="width:auto;padding:7px 12px;font-size:0.84rem;">
            <option value="all" ${filterState.priority === 'all' ? 'selected' : ''}>Any priority</option>
            <option value="high" ${filterState.priority === 'high' ? 'selected' : ''}>High priority</option>
            <option value="medium" ${filterState.priority === 'medium' ? 'selected' : ''}>Medium priority</option>
            <option value="low" ${filterState.priority === 'low' ? 'selected' : ''}>Low priority</option>
          </select>

          <button class="chip ${filterState.groupByCategory ? 'active' : ''}" type="button" id="tf-group-toggle">
            Group by category
          </button>
        </div>

        <input class="input" id="tf-search" type="search" placeholder="Search tasks or notes..." value="${Utils.escapeHtml(filterState.query)}" style="max-width:240px;padding:7px 12px;font-size:0.85rem;" />
      </div>

      <div id="tasks-results-host">
        ${renderListContent()}
      </div>
    `;

    // Quick add form
    container.querySelector('#tasks-quick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#qc-title').value.trim();
      if (!title) return;
      Store.addTask({
        title,
        categoryId: container.querySelector('#qc-category').value,
        plannedDate: container.querySelector('#qc-date').value || '',
        priority: container.querySelector('#qc-priority').value
      });
      Toast.show('Task added.', 'soft-sage');
    });

    // Buttons
    container.querySelector('#tasks-detailed-add').addEventListener('click', () => Modal.openTaskModal());
    container.querySelector('#tasks-manage-cats').addEventListener('click', () => Modal.openCategoriesModal());

    const emptyAdd = container.querySelector('#tasks-empty-add');
    if (emptyAdd) emptyAdd.addEventListener('click', () => Modal.openTaskModal());

    const reschedBtn = container.querySelector('#tasks-reschedule-unfinished');
    if (reschedBtn) {
      reschedBtn.addEventListener('click', () => {
        const today = Utils.todayKey();
        unfinished.forEach((t) => Store.updateTask(t.id, { plannedDate: today }));
        Toast.show(`Moved ${unfinished.length} unfinished task${unfinished.length > 1 ? 's' : ''} gently to today.`, 'soft-sage');
      });
    }

    // Category chips
    container.querySelector('#tasks-cat-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      filterState.categoryId = chip.dataset.cat;
      renderTasks(container);
    });

    container.querySelector('#tf-status').addEventListener('change', (e) => {
      filterState.status = e.target.value;
      renderTasks(container);
    });

    container.querySelector('#tf-priority').addEventListener('change', (e) => {
      filterState.priority = e.target.value;
      renderTasks(container);
    });

    container.querySelector('#tf-group-toggle').addEventListener('click', () => {
      filterState.groupByCategory = !filterState.groupByCategory;
      renderTasks(container);
    });

    const searchInput = container.querySelector('#tf-search');
    searchInput.addEventListener('input', (e) => {
      filterState.query = e.target.value;
      renderTasks(container);
      const nextInput = container.querySelector('#tf-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    // Task actions & drag-and-drop reordering
    UI.bindTaskListEvents(container.querySelector('#tasks-results-host'), { draggable: true });
  }

  LifeOS.Views.tasks = renderTasks;
})(window.LifeOS);

