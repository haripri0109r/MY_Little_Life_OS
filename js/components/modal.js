/* ==========================================================================
   My Little Life OS — Shared Modals & Reusable Task Row Renderer
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  let activeCleanup = null;

  function openModal(html, onMount) {
    const backdrop = document.getElementById('modal-backdrop');
    const panel = document.getElementById('modal-panel');
    if (!backdrop || !panel) return;
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    panel.innerHTML = html;
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');

    const closeBtn = panel.querySelector('[data-close-modal]');
    const onBackdropClick = (e) => {
      if (e.target === backdrop) closeModal();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    backdrop.addEventListener('click', onBackdropClick);
    document.addEventListener('keydown', onKeyDown);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    activeCleanup = () => {
      backdrop.removeEventListener('click', onBackdropClick);
      document.removeEventListener('keydown', onKeyDown);
    };

    if (typeof onMount === 'function') {
      onMount(panel);
    }
  }

  function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    const panel = document.getElementById('modal-panel');
    if (!backdrop || !panel) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  }

  /* ---- Task Create / Edit Modal ---- */
  function openTaskModal(options = {}) {
    const { Store, Utils, Toast } = LifeOS;
    const state = Store.getState();
    const editing = options.taskId
      ? state.tasks.find((t) => t.id === options.taskId)
      : null;

    const defaults = {
      title: options.prefillTitle || '',
      categoryId: options.categoryId || state.categories[0]?.id || 'cat_career',
      activity: options.activity || '',
      priority: 'medium',
      plannedDate: options.plannedDate !== undefined ? options.plannedDate : Utils.todayKey(),
      startTime: options.startTime || '',
      duration: '',
      status: 'not_started',
      isBig3: Boolean(options.isBig3),
      recurrence: 'none',
      deadline: '',
      notes: options.notes || '',
      lowEnergyText: '',
      leaveGoalId: options.leaveGoalId || '',
      subtasks: []
    };

    const form = editing ? { ...defaults, ...editing, subtasks: (editing.subtasks || []).map((s) => ({ ...s })) } : defaults;
    const categories = state.categories;
    const goals = state.leavePlan.goals || [];

    const buildActivityOptions = (catId, currentVal) => {
      const cat = categories.find((c) => c.id === catId) || categories[0];
      const acts = cat ? cat.activities : [];
      const opts = ['<option value="">General / No specific activity</option>'];
      acts.forEach((a) => {
        opts.push(`<option value="${Utils.escapeHtml(a)}" ${a === currentVal ? 'selected' : ''}>${Utils.escapeHtml(a)}</option>`);
      });
      if (currentVal && !acts.includes(currentVal)) {
        opts.push(`<option value="${Utils.escapeHtml(currentVal)}" selected>${Utils.escapeHtml(currentVal)}</option>`);
      }
      return opts.join('');
    };

    const html = `
      <div class="modal-header">
        <h2 class="modal-title">${editing ? 'Edit Task' : 'New Task'}</h2>
        <button class="btn btn-ghost btn-icon" type="button" data-close-modal aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <form id="task-modal-form" class="modal-body">
        <div class="field">
          <label class="field-label" for="tm-title">What would you like to do?</label>
          <input class="input" id="tm-title" name="title" type="text" required placeholder="e.g. Solve 2 Sliding Window problems or Read 15 pages" value="${Utils.escapeHtml(form.title)}" />
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="tm-category">Category</label>
            <select class="select" id="tm-category" name="categoryId">
              ${categories.map((c) => `<option value="${c.id}" ${c.id === form.categoryId ? 'selected' : ''}>${Utils.escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="tm-activity">Activity (optional)</label>
            <select class="select" id="tm-activity" name="activity">
              ${buildActivityOptions(form.categoryId, form.activity)}
            </select>
          </div>
        </div>

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="tm-priority">Priority</label>
            <select class="select" id="tm-priority" name="priority">
              <option value="high" ${form.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="medium" ${form.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="low" ${form.priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="tm-status">Status</label>
            <select class="select" id="tm-status" name="status">
              <option value="not_started" ${form.status === 'not_started' ? 'selected' : ''}>Not started</option>
              <option value="in_progress" ${form.status === 'in_progress' ? 'selected' : ''}>In progress</option>
              <option value="completed" ${form.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="tm-recurrence">Repeat</label>
            <select class="select" id="tm-recurrence" name="recurrence">
              <option value="none" ${form.recurrence === 'none' ? 'selected' : ''}>One-time</option>
              <option value="daily" ${form.recurrence === 'daily' ? 'selected' : ''}>Daily</option>
              <option value="weekdays" ${form.recurrence === 'weekdays' ? 'selected' : ''}>Weekdays</option>
              <option value="weekly" ${form.recurrence === 'weekly' ? 'selected' : ''}>Weekly</option>
            </select>
          </div>
        </div>

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="tm-date">Planned date (optional)</label>
            <input class="input" id="tm-date" name="plannedDate" type="date" value="${Utils.escapeHtml(form.plannedDate)}" />
          </div>
          <div class="field">
            <label class="field-label" for="tm-time">Start time (optional)</label>
            <input class="input" id="tm-time" name="startTime" type="time" value="${Utils.escapeHtml(form.startTime)}" />
          </div>
          <div class="field">
            <label class="field-label" for="tm-duration">Est. minutes (optional)</label>
            <input class="input" id="tm-duration" name="duration" type="number" min="5" max="480" step="5" placeholder="e.g. 45" value="${Utils.escapeHtml(form.duration)}" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="tm-deadline">Deadline (optional)</label>
            <input class="input" id="tm-deadline" name="deadline" type="date" value="${Utils.escapeHtml(form.deadline)}" />
          </div>
          <div class="field">
            <label class="field-label" for="tm-goal">Leave Goal (optional)</label>
            <select class="select" id="tm-goal" name="leaveGoalId">
              <option value="">Not linked to a leave goal</option>
              ${goals.map((g) => `<option value="${g.id}" ${g.id === form.leaveGoalId ? 'selected' : ''}>${Utils.escapeHtml(g.title)}</option>`).join('')}
            </select>
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:10px;padding:10px 13px;border-radius:12px;background:var(--sand-soft);color:var(--sand-deep);font-size:0.86rem;cursor:pointer;">
          <input type="checkbox" id="tm-big3" name="isBig3" ${form.isBig3 ? 'checked' : ''} />
          <span><strong>Mark as a Big 3 Priority</strong> for this day (max 3 per day)</span>
        </label>

        <div class="field">
          <label class="field-label" for="tm-low-energy">Low-Energy tiny version (optional)</label>
          <input class="input" id="tm-low-energy" name="lowEnergyText" type="text" placeholder="e.g. Just read one problem statement for 10 calm minutes" value="${Utils.escapeHtml(form.lowEnergyText)}" />
        </div>

        <div class="field">
          <label class="field-label">Subtasks</label>
          <div id="tm-subtasks-list" style="display:flex;flex-direction:column;gap:6px;margin-bottom:6px;"></div>
          <div style="display:flex;gap:8px;">
            <input class="input" id="tm-subtask-input" type="text" placeholder="Add a smaller step..." />
            <button class="btn btn-soft" type="button" id="tm-add-subtask">Add</button>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="tm-notes">Notes</label>
          <textarea class="textarea" id="tm-notes" name="notes" placeholder="Links, thoughts, or gentle reminders...">${Utils.escapeHtml(form.notes)}</textarea>
        </div>

        <div class="modal-footer" style="justify-content:space-between;">
          <div>
            ${editing ? '<button class="btn btn-rose-soft" type="button" id="tm-delete-btn">Delete</button>' : ''}
          </div>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-soft" type="button" data-close-modal>Cancel</button>
            <button class="btn btn-primary" type="submit">${editing ? 'Save Changes' : 'Add Task'}</button>
          </div>
        </div>
      </form>
    `;

    openModal(html, (panel) => {
      const catSelect = panel.querySelector('#tm-category');
      const actSelect = panel.querySelector('#tm-activity');
      const subtasksList = panel.querySelector('#tm-subtasks-list');
      const subtaskInput = panel.querySelector('#tm-subtask-input');
      const addSubBtn = panel.querySelector('#tm-add-subtask');
      const formEl = panel.querySelector('#task-modal-form');

      let draftSubtasks = [...form.subtasks];

      const renderSubtasks = () => {
        if (!draftSubtasks.length) {
          subtasksList.innerHTML = '';
          return;
        }
        subtasksList.innerHTML = draftSubtasks
          .map(
            (st, idx) => `
            <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:var(--bg-subtle);">
              <input type="checkbox" data-st-toggle="${idx}" ${st.done ? 'checked' : ''} />
              <span style="flex:1;font-size:0.86rem;${st.done ? 'text-decoration:line-through;color:var(--ink-muted);' : ''}">${Utils.escapeHtml(st.title)}</span>
              <button class="btn btn-ghost btn-sm" type="button" data-st-remove="${idx}" aria-label="Remove subtask">×</button>
            </div>
          `
          )
          .join('');
      };

      renderSubtasks();

      const addSubtask = () => {
        const val = subtaskInput.value.trim();
        if (!val) return;
        draftSubtasks.push({ id: Utils.uid('st'), title: val, done: false });
        subtaskInput.value = '';
        renderSubtasks();
        subtaskInput.focus();
      };

      addSubBtn.addEventListener('click', addSubtask);
      subtaskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addSubtask();
        }
      });

      subtasksList.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-st-remove]');
        if (rm) {
          draftSubtasks.splice(Number(rm.dataset.stRemove), 1);
          renderSubtasks();
        }
      });

      subtasksList.addEventListener('change', (e) => {
        const tg = e.target.closest('[data-st-toggle]');
        if (tg) {
          const i = Number(tg.dataset.stToggle);
          draftSubtasks[i].done = tg.checked;
          renderSubtasks();
        }
      });

      catSelect.addEventListener('change', () => {
        actSelect.innerHTML = buildActivityOptions(catSelect.value, '');
      });

      const delBtn = panel.querySelector('#tm-delete-btn');
      if (delBtn && editing) {
        delBtn.addEventListener('click', () => {
          Store.deleteTask(editing.id);
          Toast.show('Task removed.');
          closeModal();
        });
      }

      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(formEl);
        const payload = {
          title: String(fd.get('title') || '').trim(),
          categoryId: fd.get('categoryId'),
          activity: fd.get('activity') || '',
          priority: fd.get('priority') || 'medium',
          status: fd.get('status') || 'not_started',
          recurrence: fd.get('recurrence') || 'none',
          plannedDate: fd.get('plannedDate') || '',
          startTime: fd.get('startTime') || '',
          duration: fd.get('duration') ? Number(fd.get('duration')) : '',
          deadline: fd.get('deadline') || '',
          leaveGoalId: fd.get('leaveGoalId') || '',
          isBig3: panel.querySelector('#tm-big3').checked,
          lowEnergyText: String(fd.get('lowEnergyText') || '').trim(),
          notes: String(fd.get('notes') || '').trim(),
          subtasks: draftSubtasks
        };
        if (!payload.title) return;

        // Check Big 3 cap nicely
        if (payload.isBig3 && payload.plannedDate) {
          const existingBig3 = Store.getBig3ForDate(payload.plannedDate).filter(
            (t) => !editing || t.id !== editing.id
          );
          if (existingBig3.length >= 3) {
            Toast.show('This day already has 3 Big 3 priorities — saved as a regular task.', 'soft-lavender');
            payload.isBig3 = false;
          }
        }

        if (editing) {
          Store.updateTask(editing.id, payload);
          Toast.show('Task updated.', 'soft-sage');
        } else {
          Store.addTask(payload);
          Toast.show('Added to your space.', 'soft-sage');
        }
        if (typeof options.onSaved === 'function') options.onSaved();
        closeModal();
      });

      panel.querySelector('#tm-title').focus();
    });
  }

  /* ---- Categories & Activities Manager Modal ---- */
  function openCategoriesModal() {
    const { Store, Defaults, Utils, Toast } = LifeOS;

    const renderBody = () => {
      const cats = Store.getState().categories;
      const swatches = Defaults.CATEGORY_SWATCHES;

      return `
        <div class="modal-header">
          <div>
            <h2 class="modal-title">My Categories &amp; Activities</h2>
            <p class="card-subtitle">Customize your personal areas anytime.</p>
          </div>
          <button class="btn btn-ghost btn-icon" type="button" data-close-modal aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="modal-body">
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${cats
              .map((cat) => {
                const sw = Store.getSwatch(cat.swatch);
                return `
                  <div class="card-subtle" style="background:var(--bg-input);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <span class="pill-dot" style="width:10px;height:10px;background:${sw.color};"></span>
                        <strong style="font-size:0.95rem;">${Utils.escapeHtml(cat.name)}</strong>
                      </div>
                      ${cats.length > 1 ? `<button class="btn btn-ghost btn-sm" type="button" data-del-cat="${cat.id}" style="color:var(--rose-deep);">Remove</button>` : ''}
                    </div>
                    <div class="chip-row" style="margin-bottom:10px;">
                      ${cat.activities
                        .map(
                          (act) => `
                          <span class="pill" style="background:${sw.bg};color:${sw.text};">
                            ${Utils.escapeHtml(act)}
                            <button type="button" data-del-act="${cat.id}" data-act-name="${Utils.escapeHtml(act)}" style="border:none;background:none;color:inherit;padding:0 0 0 4px;font-weight:700;" aria-label="Remove activity">×</button>
                          </span>
                        `
                        )
                        .join('')}
                    </div>
                    <div style="display:flex;gap:8px;">
                      <input class="input" type="text" data-new-act-input="${cat.id}" placeholder="Add a custom activity to ${Utils.escapeHtml(cat.name)}..." style="padding:7px 11px;font-size:0.84rem;" />
                      <button class="btn btn-soft btn-sm" type="button" data-add-act="${cat.id}">Add</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="card-subtle" style="background:var(--lavender-soft);border-color:rgba(145,128,171,0.25);">
            <div style="font-weight:600;font-size:0.9rem;color:var(--lavender-deep);margin-bottom:10px;">Create a new custom category</div>
            <div class="form-grid-2" style="margin-bottom:10px;">
              <input class="input" id="new-cat-name" type="text" placeholder="e.g. Creative Writing or Finance" />
              <select class="select" id="new-cat-swatch">
                ${swatches.map((s) => `<option value="${s.id}">${s.label}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;gap:8px;">
              <input class="input" id="new-cat-acts" type="text" placeholder="Starter activities (comma separated, optional)" />
              <button class="btn btn-lavender" type="button" id="create-cat-btn">Create</button>
            </div>
          </div>
        </div>
      `;
    };

    const mount = () => {
      openModal(renderBody(), (panel) => {
        panel.addEventListener('click', (e) => {
          const addActBtn = e.target.closest('[data-add-act]');
          if (addActBtn) {
            const catId = addActBtn.dataset.addAct;
            const input = panel.querySelector(`[data-new-act-input="${catId}"]`);
            if (input && input.value.trim()) {
              Store.addActivityToCategory(catId, input.value.trim());
              Toast.show('Activity added.', 'soft-sage');
              mount();
            }
            return;
          }

          const delActBtn = e.target.closest('[data-del-act]');
          if (delActBtn) {
            Store.removeActivityFromCategory(delActBtn.dataset.delAct, delActBtn.dataset.actName);
            mount();
            return;
          }

          const delCatBtn = e.target.closest('[data-del-cat]');
          if (delCatBtn) {
            Store.deleteCategory(delCatBtn.dataset.delCat);
            Toast.show('Category removed.');
            mount();
            return;
          }

          if (e.target.closest('#create-cat-btn')) {
            const name = panel.querySelector('#new-cat-name').value.trim();
            const swatch = panel.querySelector('#new-cat-swatch').value;
            const actsRaw = panel.querySelector('#new-cat-acts').value;
            if (!name) return;
            const acts = actsRaw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            Store.addCategory(name, swatch, acts);
            Toast.show(`Created "${name}".`, 'soft-sage');
            mount();
          }
        });
      });
    };

    mount();
  }

  /* ---- My Setup / Settings, Optional Demo Content & Backup Modal ---- */
  function openSettingsModal() {
    const { Store, Utils, Toast } = LifeOS;
    const state = Store.getState();

    const html = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">My Setup &amp; Data</h2>
          <p class="card-subtitle">Private to this browser. No account or cloud required.</p>
        </div>
        <button class="btn btn-ghost btn-icon" type="button" data-close-modal aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <div class="modal-body">
        <div class="field">
          <label class="field-label" for="set-username">What should My Space call you?</label>
          <div style="display:flex;gap:8px;">
            <input class="input" id="set-username" type="text" placeholder="Your name or nickname" value="${Utils.escapeHtml(state.settings.userName)}" />
            <button class="btn btn-primary" type="button" id="save-username-btn">Save</button>
          </div>
        </div>

        <div class="card-subtle" style="background:var(--lavender-soft);border-color:rgba(145,128,171,0.22);">
          <div style="font-weight:600;font-size:0.92rem;color:var(--lavender-deep);margin-bottom:4px;">Optional Sample Demo Content</div>
          <p style="font-size:0.83rem;color:var(--ink-secondary);margin-bottom:12px;">
            Want to see how a planned college break looks with sample tasks, DSA logs, memories, and Brain Dump ideas? Load demo content anytime or clear back to a clean slate.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button class="btn btn-lavender btn-sm" type="button" id="load-demo-btn">Load Sample Leave Data</button>
            <button class="btn btn-soft btn-sm" type="button" id="clear-fresh-btn">Start with a Clean Slate</button>
          </div>
        </div>

        <div class="card-subtle">
          <div style="font-weight:600;font-size:0.92rem;margin-bottom:4px;">Backup &amp; Restore</div>
          <p style="font-size:0.83rem;color:var(--ink-muted);margin-bottom:12px;">
            Export everything as a local JSON file or restore from a previous backup.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button class="btn btn-soft btn-sm" type="button" id="export-json-btn">Export Backup (.json)</button>
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              Import Backup (.json)
              <input type="file" id="import-json-input" accept="application/json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>
    `;

    openModal(html, (panel) => {
      panel.querySelector('#save-username-btn').addEventListener('click', () => {
        const val = panel.querySelector('#set-username').value.trim();
        Store.updateSettings({ userName: val });
        Toast.show('Greeting updated.', 'soft-sage');
        closeModal();
      });

      panel.querySelector('#load-demo-btn').addEventListener('click', () => {
        Store.loadDemoData();
        Toast.show('Loaded optional sample leave data.', 'soft-lavender');
        closeModal();
      });

      panel.querySelector('#clear-fresh-btn').addEventListener('click', () => {
        Store.clearToFreshSpace();
        Toast.show('Workspace cleared to a fresh slate.');
        closeModal();
      });

      panel.querySelector('#export-json-btn').addEventListener('click', () => {
        const blob = new Blob([Store.exportJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `my-little-life-os-${Utils.todayKey()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Toast.show('Backup downloaded.', 'soft-sage');
      });

      panel.querySelector('#import-json-input').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            Store.importJson(String(reader.result));
            Toast.show('Backup restored successfully.', 'soft-sage');
            closeModal();
          } catch {
            Toast.show('Could not read that JSON file.');
          }
        };
        reader.readAsText(file);
      });
    });
  }

  /* ---- Reusable Task Row Renderer & Event Binder ---- */
  function renderTaskRow(task, opts = {}) {
    const { Store, Utils } = LifeOS;
    const cat = Store.getCategory(task.categoryId);
    const sw = Store.getCategoryStyle(task.categoryId);
    const lowEnergy = Store.getState().settings.lowEnergyMode;
    const isDone = task.status === 'completed';
    const subtasks = task.subtasks || [];
    const doneSubs = subtasks.filter((s) => s.done).length;

    const priorityLabel = task.priority === 'high' ? 'High' : task.priority === 'low' ? 'Low' : 'Medium';

    return `
      <div class="task-item ${isDone ? 'completed' : ''}" data-task-id="${task.id}" ${opts.draggable ? 'draggable="true"' : ''}>
        <button class="task-check ${isDone ? 'checked' : ''}" type="button" data-action="toggle-complete" data-task-id="${task.id}" aria-label="${isDone ? 'Mark not done' : 'Mark complete'}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </button>

        <div class="task-body">
          <div class="task-title-row">
            <span class="task-title">${Utils.escapeHtml(task.title)}</span>
            ${task.status === 'in_progress' ? '<span class="pill pill-status-in-progress">In progress</span>' : ''}
            ${task.recurrence && task.recurrence !== 'none' ? `<span class="pill pill-neutral">↻ ${task.recurrence}</span>` : ''}
          </div>

          <div class="task-meta">
            ${cat ? `<span class="pill" style="background:${sw.bg};color:${sw.text};"><span class="pill-dot" style="background:${sw.color};"></span>${Utils.escapeHtml(cat.name)}</span>` : ''}
            ${task.activity ? `<span class="pill pill-neutral">${Utils.escapeHtml(task.activity)}</span>` : ''}
            <span class="pill pill-priority-${task.priority}">${priorityLabel}</span>
            ${opts.showDate !== false && task.plannedDate ? `<span>📅 ${Utils.escapeHtml(Utils.formatShortDate(task.plannedDate))}</span>` : ''}
            ${task.startTime ? `<span>🕒 ${Utils.formatTime(task.startTime)}</span>` : ''}
            ${task.duration ? `<span>⏱ ${Utils.formatDuration(task.duration)}</span>` : ''}
            ${task.deadline ? `<span>Due ${Utils.formatShortDate(task.deadline)}</span>` : ''}
            ${subtasks.length ? `<span>✓ ${doneSubs}/${subtasks.length} steps</span>` : ''}
          </div>

          ${lowEnergy && !isDone ? `<div class="task-low-energy-hint">🌙 ${Utils.escapeHtml(Utils.getLowEnergyVersion(task))}</div>` : ''}

          ${opts.showSubtasks && subtasks.length
            ? `<div class="subtasks-mini">
                ${subtasks
                  .map(
                    (st) => `
                  <div class="subtask-row ${st.done ? 'done' : ''}">
                    <button type="button" class="subtask-checkbox ${st.done ? 'checked' : ''}" data-action="toggle-subtask" data-task-id="${task.id}" data-subtask-id="${st.id}" aria-label="Toggle subtask">
                      ${st.done ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>' : ''}
                    </button>
                    <span>${Utils.escapeHtml(st.title)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : ''}
        </div>

        <div class="task-actions">
          ${opts.showBig3 !== false
            ? `<button class="star-btn ${task.isBig3 ? 'active' : ''}" type="button" data-action="toggle-big3" data-task-id="${task.id}" title="${task.isBig3 ? 'Remove from Big 3' : 'Pin as Big 3 priority'}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="${task.isBig3 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>`
            : ''}
          <button class="btn btn-ghost btn-icon" type="button" data-action="edit-task" data-task-id="${task.id}" title="Edit task">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  function bindTaskListEvents(container, opts = {}) {
    const { Store, Toast } = LifeOS;
    let draggedId = null;

    container.addEventListener('click', (e) => {
      const checkBtn = e.target.closest('[data-action="toggle-complete"]');
      if (checkBtn) {
        const id = checkBtn.dataset.taskId;
        const before = Store.getState().tasks.find((t) => t.id === id);
        const becomingDone = before && before.status !== 'completed';
        if (becomingDone) {
          Toast.celebrate(checkBtn);
        }
        Store.toggleTaskComplete(id);
        if (becomingDone) {
          Toast.show('Nicely done — take a breath.', 'soft-sage');
        }
        return;
      }

      const subBtn = e.target.closest('[data-action="toggle-subtask"]');
      if (subBtn) {
        Store.toggleSubtask(subBtn.dataset.taskId, subBtn.dataset.subtaskId);
        return;
      }

      const starBtn = e.target.closest('[data-action="toggle-big3"]');
      if (starBtn) {
        const res = Store.toggleBig3(starBtn.dataset.taskId);
        if (!res.ok && res.reason === 'big3_limit') {
          Toast.show('Big 3 is full (max 3 for that day). Unstar one first to swap!', 'soft-lavender');
        }
        return;
      }

      const editBtn = e.target.closest('[data-action="edit-task"]');
      if (editBtn) {
        openTaskModal({ taskId: editBtn.dataset.taskId });
      }
    });

    if (opts.draggable) {
      container.addEventListener('dragstart', (e) => {
        const row = e.target.closest('.task-item[draggable="true"]');
        if (!row) return;
        draggedId = row.dataset.taskId;
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedId);
      });

      container.addEventListener('dragend', (e) => {
        const row = e.target.closest('.task-item');
        if (row) row.classList.remove('dragging');
        container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
        draggedId = null;
      });

      container.addEventListener('dragover', (e) => {
        const row = e.target.closest('.task-item[draggable="true"]');
        if (!row || !draggedId || row.dataset.taskId === draggedId) return;
        e.preventDefault();
        container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
        row.classList.add('drag-over');
      });

      container.addEventListener('drop', (e) => {
        const row = e.target.closest('.task-item[draggable="true"]');
        if (!row || !draggedId) return;
        e.preventDefault();
        const targetId = row.dataset.taskId;
        row.classList.remove('drag-over');
        if (targetId && targetId !== draggedId) {
          Store.reorderTasks(draggedId, targetId);
        }
      });
    }
  }

  LifeOS.Modal = {
    open: openModal,
    close: closeModal,
    openTaskModal,
    openCategoriesModal,
    openSettingsModal
  };

  LifeOS.UI = {
    renderTaskRow,
    bindTaskListEvents
  };
})(window.LifeOS);
