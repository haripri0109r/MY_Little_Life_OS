/* ==========================================================================
   My Little Life OS — Unique Personal Spaces
   Brain Dump · Surprise Me · Leave Memories · Unfinished Business · Future Me
   ========================================================================== */

window.LifeOS = window.LifeOS || {};
window.LifeOS.Views = window.LifeOS.Views || {};

(function (LifeOS) {
  /* ========================================================================
     B. BRAIN DUMP
     ======================================================================== */
  function renderBrainDump(container) {
    const { Store, Utils, Modal, Toast } = LifeOS;
    const notes = Store.getState().brainDump || [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Brain Dump</h1>
          <p class="page-subtitle">Drop random thoughts, sparks, links, or “someday” ideas here — turn any of them into a task whenever you're ready.</p>
        </div>
        <span class="pill pill-neutral">${notes.length} ${notes.length === 1 ? 'note' : 'notes'}</span>
      </div>

      <form class="card" id="bd-form" style="margin-bottom:22px;">
        <div class="field" style="margin-bottom:12px;">
          <label class="field-label" for="bd-text">What's floating around in your mind?</label>
          <textarea class="textarea" id="bd-text" required placeholder="An Agentic AI experiment, a movie recommendation, a chapter to revise, or just something to remember later..."></textarea>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:0.8rem;color:var(--ink-muted);">Tag:</span>
            <select class="select" id="bd-tag" style="width:auto;padding:6px 12px;font-size:0.84rem;">
              <option value="Thought">Thought</option>
              <option value="Idea">Idea</option>
              <option value="Later">Do later</option>
              <option value="Fun">Fun &amp; curiosity</option>
              <option value="Career">Career spark</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit">Drop into Brain Dump</button>
        </div>
      </form>

      ${notes.length
        ? `<div class="dump-grid" id="bd-list">
            ${notes
              .map(
                (n) => `
                <article class="dump-card">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span class="pill" style="background:var(--lavender-soft);color:var(--lavender-deep);">${Utils.escapeHtml(n.tag || 'Thought')}</span>
                    <span style="font-size:0.75rem;color:var(--ink-muted);">${Utils.formatShortDate(n.createdAt)}</span>
                  </div>
                  <p class="dump-text">${Utils.escapeHtml(n.text)}</p>
                  <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px dashed var(--border-subtle);">
                    <button class="btn btn-soft btn-sm" type="button" data-bd-convert="${n.id}">Convert to Task →</button>
                    <button class="btn btn-ghost btn-sm" type="button" data-bd-del="${n.id}" style="color:var(--ink-muted);">Dismiss</button>
                  </div>
                </article>
              `
              )
              .join('')}
          </div>`
        : `<div class="empty-state">
            <div class="empty-state-title">Clear headspace</div>
            <div class="empty-state-desc">Whenever a random thought pops up during your break, park it here instead of letting it interrupt your calm.</div>
          </div>`}
    `;

    container.querySelector('#bd-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = container.querySelector('#bd-text').value.trim();
      const tag = container.querySelector('#bd-tag').value;
      if (!text) return;
      Store.addBrainDump(text, tag);
      Toast.show('Parked safely in Brain Dump.', 'soft-lavender');
    });

    const list = container.querySelector('#bd-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const conv = e.target.closest('[data-bd-convert]');
        if (conv) {
          const item = notes.find((n) => n.id === conv.dataset.bdConvert);
          if (!item) return;
          Modal.openTaskModal({
            prefillTitle: item.text.length > 90 ? item.text.slice(0, 87) + '...' : item.text,
            notes: item.text.length > 90 ? item.text : '',
            onSaved: () => Store.deleteBrainDump(item.id)
          });
          return;
        }
        const del = e.target.closest('[data-bd-del]');
        if (del) {
          Store.deleteBrainDump(del.dataset.bdDel);
          Toast.show('Thought cleared.');
        }
      });
    }
  }

  /* ========================================================================
     D. SURPRISE ME
     ======================================================================== */
  const surpriseState = {
    mode: 'any', // 'any' | 'useful' | 'fun' | 'gentle'
    current: null
  };

  function pickSurprise(mode) {
    const { Store, Utils } = LifeOS;
    const state = Store.getState();
    const pendingTasks = Store.getTasks().filter((t) => t.status !== 'completed');
    const pool = [];

    // Pending tasks
    pendingTasks.forEach((t) => {
      const cat = Store.getCategory(t.categoryId);
      const isFun = t.categoryId === 'cat_fun' || t.categoryId === 'cat_health';
      if (mode === 'useful' && isFun) return;
      if (mode === 'fun' && !isFun) return;
      pool.push({
        source: 'Pending Task',
        kind: 'task',
        taskId: t.id,
        categoryId: t.categoryId,
        title: mode === 'gentle' ? Utils.getLowEnergyVersion(t) : t.title,
        subtitle: `${cat ? cat.name : 'Task'}${t.duration ? ` · ~${Utils.formatDuration(t.duration)}` : ''}`,
        badge: isFun ? 'Fun & Refresh' : 'Useful Step'
      });
    });

    // Relaxation / Fun prompts
    if (mode === 'any' || mode === 'fun' || mode === 'gentle') {
      Utils.RELAXATION_PROMPTS.forEach((r) => {
        pool.push({
          source: 'Cozy Recharge',
          kind: 'idea',
          categoryId: 'cat_fun',
          title: r.title,
          subtitle: `${r.tag} · purely for your joy`,
          badge: 'Fun & Relaxing'
        });
      });
    }

    // Personal category activities as gentle inspiration
    if (mode === 'any' || mode === 'useful') {
      state.categories.forEach((c) => {
        (c.activities || []).forEach((act) => {
          pool.push({
            source: 'Personal Interest',
            kind: 'idea',
            categoryId: c.id,
            title: `Spend 25 curious minutes on ${act}`,
            subtitle: c.name,
            badge: c.id === 'cat_fun' ? 'Explore' : 'Curiosity'
          });
        });
      });
    }

    if (!pool.length) {
      return {
        source: 'Gentle Reminder',
        kind: 'idea',
        categoryId: 'cat_fun',
        title: 'Take a slow walk, stretch, or put on your favourite song',
        subtitle: 'You have an open slate right now.',
        badge: 'Recharge'
      };
    }

    // Avoid repeating exact same suggestion back-to-back
    let chosen = pool[Math.floor(Math.random() * pool.length)];
    if (surpriseState.current && pool.length > 1 && chosen.title === surpriseState.current.title) {
      chosen = pool[(pool.indexOf(chosen) + 1) % pool.length];
    }
    return chosen;
  }

  function renderSurprise(container) {
    const { Store, Utils, Toast } = LifeOS;
    if (!surpriseState.current) {
      surpriseState.current = pickSurprise(surpriseState.mode);
    }
    const item = surpriseState.current;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Surprise Me</h1>
          <p class="page-subtitle">Not sure what to do next? Let your own tasks and interests offer one gentle nudge.</p>
        </div>
      </div>

      <div class="chip-row" style="justify-content:center;margin-bottom:20px;" id="surprise-filters">
        <button class="chip ${surpriseState.mode === 'any' ? 'active' : ''}" type="button" data-smode="any">Anything</button>
        <button class="chip ${surpriseState.mode === 'useful' ? 'active' : ''}" type="button" data-smode="useful">Something Useful</button>
        <button class="chip ${surpriseState.mode === 'fun' ? 'active' : ''}" type="button" data-smode="fun">Fun &amp; Relaxing</button>
        <button class="chip ${surpriseState.mode === 'gentle' ? 'active' : ''}" type="button" data-smode="gentle">Low-Energy Tiny Step</button>
      </div>

      <section class="card surprise-stage surprise-pop">
        <span class="pill" style="background:var(--lavender-soft);color:var(--lavender-deep);">${Utils.escapeHtml(item.source)} · ${Utils.escapeHtml(item.badge)}</span>
        <h2 class="surprise-result-title">${Utils.escapeHtml(item.title)}</h2>
        <p style="font-size:0.9rem;color:var(--ink-secondary);margin-bottom:24px;">${Utils.escapeHtml(item.subtitle)}</p>

        <div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-primary" type="button" id="surprise-spin">✨ Suggest Another</button>
          <button class="btn btn-sage" type="button" id="surprise-accept">
            ${item.kind === 'task' ? 'Move to Today & Do It' : 'Add to Today'}
          </button>
        </div>
      </section>
    `;

    container.querySelector('#surprise-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-smode]');
      if (!btn) return;
      surpriseState.mode = btn.dataset.smode;
      surpriseState.current = pickSurprise(surpriseState.mode);
      renderSurprise(container);
    });

    container.querySelector('#surprise-spin').addEventListener('click', () => {
      surpriseState.current = pickSurprise(surpriseState.mode);
      renderSurprise(container);
    });

    container.querySelector('#surprise-accept').addEventListener('click', (e) => {
      const today = Utils.todayKey();
      if (item.kind === 'task' && item.taskId) {
        Store.updateTask(item.taskId, { plannedDate: today, status: 'in_progress' });
        Toast.celebrate(e.currentTarget);
        Toast.show('Moved to Today and marked In Progress!', 'soft-sage');
      } else {
        Store.addTask({
          title: item.title,
          categoryId: item.categoryId || 'cat_fun',
          plannedDate: today,
          priority: 'low'
        });
        Toast.celebrate(e.currentTarget);
        Toast.show('Added to Today — enjoy!', 'soft-sage');
      }
    });
  }

  /* ========================================================================
     E. LEAVE MEMORIES
     ======================================================================== */
  let memoryDate = null;

  function renderMemories(container) {
    const { Store, Utils, Toast } = LifeOS;
    const today = Utils.todayKey();
    if (!memoryDate) memoryDate = today;

    const memories = Store.getState().memories || [];
    const existing = memories.find((m) => m.date === memoryDate) || {
      date: memoryDate,
      vibe: 'Calm & steady',
      accomplished: '',
      enjoyed: '',
      learned: ''
    };

    const vibes = ['Calm & steady', 'Energized', 'Cozy & slow', 'Curious', 'Grateful', 'Recharging'];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Leave Memories</h1>
          <p class="page-subtitle">Close each day softly by remembering what you did, what brought you joy, and what you discovered.</p>
        </div>
        <span class="pill pill-neutral">${memories.length} ${memories.length === 1 ? 'memory' : 'memories'} kept</span>
      </div>

      <div class="memory-layout">
        <!-- Daily Reflection Editor -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Evening Reflection</h2>
              <p class="card-subtitle">${Utils.escapeHtml(Utils.formatFullDate(memoryDate))}</p>
            </div>
            <input class="input" id="mem-date" type="date" value="${memoryDate}" style="width:auto;padding:6px 10px;font-size:0.84rem;" />
          </div>

          <form id="mem-form" style="display:flex;flex-direction:column;gap:14px;">
            <div class="field">
              <label class="field-label">How did today feel?</label>
              <div class="chip-row" id="mem-vibe-chips">
                ${vibes
                  .map(
                    (v) => `<button type="button" class="chip ${existing.vibe === v ? 'active' : ''}" data-vibe="${Utils.escapeHtml(v)}">${Utils.escapeHtml(v)}</button>`
                  )
                  .join('')}
              </div>
              <input type="hidden" id="mem-vibe-val" value="${Utils.escapeHtml(existing.vibe)}" />
            </div>

            <div class="field">
              <label class="field-label" for="mem-acc">What I accomplished</label>
              <textarea class="textarea" id="mem-acc" placeholder="Big wins or tiny honest steps...">${Utils.escapeHtml(existing.accomplished)}</textarea>
            </div>

            <div class="field">
              <label class="field-label" for="mem-enj">What I enjoyed</label>
              <textarea class="textarea" id="mem-enj" placeholder="A good meal, music, a laugh, a peaceful walk...">${Utils.escapeHtml(existing.enjoyed)}</textarea>
            </div>

            <div class="field">
              <label class="field-label" for="mem-lrn">What I learned</label>
              <textarea class="textarea" id="mem-lrn" placeholder="Something technical, personal, or simply about your own rhythm...">${Utils.escapeHtml(existing.learned)}</textarea>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button class="btn btn-primary" type="submit">Save Memory</button>
            </div>
          </form>
        </section>

        <!-- Memory Keepsake Timeline -->
        <section>
          <h2 class="card-title" style="margin-bottom:12px;">Your Keepsake Journal</h2>
          ${memories.length
            ? `<div id="mem-timeline">
                ${memories
                  .map(
                    (m) => `
                    <article class="memory-entry-card">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <strong style="font-family:var(--font-display);font-size:1.02rem;">${Utils.escapeHtml(Utils.formatFullDate(m.date))}</strong>
                        <div style="display:flex;align-items:center;gap:6px;">
                          <span class="pill" style="background:var(--rose-soft);color:var(--rose-deep);">${Utils.escapeHtml(m.vibe)}</span>
                          <button class="btn btn-ghost btn-sm" type="button" data-mem-edit="${m.date}" style="padding:2px 6px;">Edit</button>
                          <button class="btn btn-ghost btn-sm" type="button" data-mem-del="${m.id}" style="padding:2px 6px;color:var(--ink-muted);">×</button>
                        </div>
                      </div>
                      ${m.accomplished ? `<div class="memory-q">Accomplished</div><p class="memory-a">${Utils.escapeHtml(m.accomplished)}</p>` : ''}
                      ${m.enjoyed ? `<div class="memory-q">Enjoyed</div><p class="memory-a">${Utils.escapeHtml(m.enjoyed)}</p>` : ''}
                      ${m.learned ? `<div class="memory-q">Learned</div><p class="memory-a">${Utils.escapeHtml(m.learned)}</p>` : ''}
                    </article>
                  `
                  )
                  .join('')}
              </div>`
            : `<div class="empty-state">
                <div class="empty-state-title">Your first page awaits</div>
                <div class="empty-state-desc">Write a few honest lines at the end of today — even two sentences become lovely to read back later.</div>
              </div>`}
        </section>
      </div>
    `;

    container.querySelector('#mem-date').addEventListener('change', (e) => {
      if (e.target.value) {
        memoryDate = e.target.value;
        renderMemories(container);
      }
    });

    container.querySelector('#mem-vibe-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vibe]');
      if (!btn) return;
      container.querySelectorAll('#mem-vibe-chips .chip').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      container.querySelector('#mem-vibe-val').value = btn.dataset.vibe;
    });

    container.querySelector('#mem-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const accomplished = container.querySelector('#mem-acc').value.trim();
      const enjoyed = container.querySelector('#mem-enj').value.trim();
      const learned = container.querySelector('#mem-lrn').value.trim();
      if (!accomplished && !enjoyed && !learned) {
        Toast.show('Write at least one gentle note before saving.');
        return;
      }
      Store.saveMemory({
        date: memoryDate,
        vibe: container.querySelector('#mem-vibe-val').value,
        accomplished,
        enjoyed,
        learned
      });
      Toast.show('Memory saved to your journal.', 'soft-sage');
    });

    const timeline = container.querySelector('#mem-timeline');
    if (timeline) {
      timeline.addEventListener('click', (e) => {
        const edit = e.target.closest('[data-mem-edit]');
        if (edit) {
          memoryDate = edit.dataset.memEdit;
          renderMemories(container);
          return;
        }
        const del = e.target.closest('[data-mem-del]');
        if (del) {
          Store.deleteMemory(del.dataset.memDel);
          Toast.show('Memory removed.');
        }
      });
    }
  }

  /* ========================================================================
     F. UNFINISHED BUSINESS
     ======================================================================== */
  function renderUnfinished(container) {
    const { Store, Utils, Toast } = LifeOS;
    const today = Utils.todayKey();
    const unfinished = Store.getUnfinishedTasks();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Unfinished Business</h1>
          <p class="page-subtitle">Plans shift, and that's completely normal. Calmly decide what to move forward, keep for later, or let go.</p>
        </div>
        ${unfinished.length
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sage btn-sm" type="button" id="uf-all-today">Move all to Today</button>
              <button class="btn btn-soft btn-sm" type="button" id="uf-all-backlog">Keep all in Backlog</button>
            </div>`
          : ''}
      </div>

      ${unfinished.length
        ? `<div id="uf-list">
            ${unfinished
              .map((t) => {
                const cat = Store.getCategory(t.categoryId);
                const sw = Store.getCategoryStyle(t.categoryId);
                return `
                  <article class="unfinished-item">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                      <div>
                        <div style="font-weight:600;font-size:0.98rem;">${Utils.escapeHtml(t.title)}</div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:0.78rem;color:var(--ink-muted);">
                          ${cat ? `<span class="pill" style="background:${sw.bg};color:${sw.text};">${Utils.escapeHtml(cat.name)}</span>` : ''}
                          <span>Originally planned for ${Utils.escapeHtml(Utils.formatShortDate(t.plannedDate))}</span>
                        </div>
                      </div>
                      <button class="btn btn-soft btn-sm" type="button" data-uf-done="${t.id}">✓ Actually done</button>
                    </div>

                    <div class="unfinished-actions">
                      <button class="btn btn-primary btn-sm" type="button" data-uf-today="${t.id}">Move to Today</button>
                      <button class="btn btn-soft btn-sm" type="button" data-uf-tomorrow="${t.id}">Tomorrow</button>
                      <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:var(--ink-secondary);">
                        <span>Pick date:</span>
                        <input class="input" type="date" data-uf-date="${t.id}" min="${today}" style="width:auto;padding:5px 9px;font-size:0.8rem;" />
                      </label>
                      <button class="btn btn-soft btn-sm" type="button" data-uf-keep="${t.id}">Keep without date</button>
                      <button class="btn btn-rose-soft btn-sm" type="button" data-uf-discard="${t.id}" style="margin-left:auto;">Let it go</button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>`
        : `<div class="empty-state">
            <div class="empty-state-title">Nothing lingering behind you 🌿</div>
            <div class="empty-state-desc">All past tasks have been settled, rescheduled, or gently released.</div>
          </div>`}
    `;

    const allToday = container.querySelector('#uf-all-today');
    if (allToday) {
      allToday.addEventListener('click', () => {
        unfinished.forEach((t) => Store.updateTask(t.id, { plannedDate: today, isBig3: false }));
        Toast.show('Moved everything gently to Today.', 'soft-sage');
      });
    }

    const allBacklog = container.querySelector('#uf-all-backlog');
    if (allBacklog) {
      allBacklog.addEventListener('click', () => {
        unfinished.forEach((t) => Store.updateTask(t.id, { plannedDate: '', isBig3: false }));
        Toast.show('Kept everything calmly in your unscheduled list.');
      });
    }

    const list = container.querySelector('#uf-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const done = e.target.closest('[data-uf-done]');
        if (done) {
          Toast.celebrate(done);
          Store.updateTask(done.dataset.ufDone, { status: 'completed' });
          Toast.show('Marked completed!', 'soft-sage');
          return;
        }
        const toToday = e.target.closest('[data-uf-today]');
        if (toToday) {
          Store.updateTask(toToday.dataset.ufToday, { plannedDate: today, isBig3: false });
          Toast.show('Rescheduled to Today.', 'soft-sage');
          return;
        }
        const toTmrw = e.target.closest('[data-uf-tomorrow]');
        if (toTmrw) {
          Store.updateTask(toTmrw.dataset.ufTomorrow, { plannedDate: Utils.addDays(today, 1), isBig3: false });
          Toast.show('Rescheduled to Tomorrow.', 'soft-sage');
          return;
        }
        const keep = e.target.closest('[data-uf-keep]');
        if (keep) {
          Store.updateTask(keep.dataset.ufKeep, { plannedDate: '', isBig3: false });
          Toast.show('Kept safely with no date pressure.');
          return;
        }
        const discard = e.target.closest('[data-uf-discard]');
        if (discard) {
          Store.deleteTask(discard.dataset.ufDiscard);
          Toast.show('Let go cleanly.');
        }
      });

      list.addEventListener('change', (e) => {
        const picker = e.target.closest('[data-uf-date]');
        if (picker && picker.value) {
          Store.updateTask(picker.dataset.ufDate, { plannedDate: picker.value, isBig3: false });
          Toast.show(`Moved to ${Utils.formatShortDate(picker.value)}.`, 'soft-sage');
        }
      });
    }
  }

  /* ========================================================================
     G. FUTURE ME
     ======================================================================== */
  const peekedIds = new Set();

  function renderFutureMe(container) {
    const { Store, Utils, Toast } = LifeOS;
    const today = Utils.todayKey();
    const notes = Store.getState().futureMe || [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Future Me</h1>
          <p class="page-subtitle">Write letters, quiet intentions, and kind reminders to the version of you waiting ahead.</p>
        </div>
      </div>

      <form class="card" id="fm-form" style="margin-bottom:22px;">
        <div class="form-grid-3" style="margin-bottom:12px;">
          <div class="field" style="grid-column:span 2;">
            <label class="field-label" for="fm-title">Title</label>
            <input class="input" id="fm-title" type="text" required placeholder="e.g. For the last day of holidays, or Before placement season" />
          </div>
          <div class="field">
            <label class="field-label" for="fm-kind">Type</label>
            <select class="select" id="fm-kind">
              <option value="letter">Letter / Time Capsule</option>
              <option value="reminder">Pinned Reminder</option>
              <option value="goal">Future Intention</option>
            </select>
          </div>
        </div>

        <div class="field" style="margin-bottom:12px;">
          <label class="field-label" for="fm-body">Message to yourself</label>
          <textarea class="textarea" id="fm-body" required placeholder="Dear future me..."></textarea>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:0.83rem;color:var(--ink-secondary);">
            <span>Optional “Open on” date:</span>
            <input class="input" id="fm-open-date" type="date" style="width:auto;padding:6px 10px;font-size:0.84rem;" />
          </label>
          <button class="btn btn-lavender" type="submit">Seal &amp; Save</button>
        </div>
      </form>

      ${notes.length
        ? `<div class="future-grid" id="fm-list">
            ${notes
              .map((n) => {
                const isSealed = n.openDate && n.openDate > today && !peekedIds.has(n.id);
                const kindLabel = n.kind === 'reminder' ? 'Pinned Reminder' : n.kind === 'goal' ? 'Future Intention' : 'Letter';
                return `
                  <article class="future-letter-card ${isSealed ? 'sealed' : n.kind === 'reminder' ? 'reminder' : ''}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                      <span class="pill pill-neutral">${kindLabel}</span>
                      <button class="btn btn-ghost btn-sm" type="button" data-fm-del="${n.id}" style="padding:2px 6px;color:var(--ink-muted);">×</button>
                    </div>
                    <h3 style="font-size:1.12rem;">${Utils.escapeHtml(n.title)}</h3>
                    ${isSealed
                      ? `<div style="padding:14px;border-radius:14px;background:rgba(255,255,255,0.65);text-align:center;">
                          <div style="font-size:1.25rem;margin-bottom:4px;">✉️</div>
                          <div style="font-size:0.84rem;color:var(--lavender-deep);font-weight:500;">Sealed until ${Utils.escapeHtml(Utils.formatFullDate(n.openDate))}</div>
                          <button class="btn btn-ghost btn-sm" type="button" data-fm-peek="${n.id}" style="margin-top:8px;color:var(--lavender-deep);">Open early anyway</button>
                        </div>`
                      : `<p style="font-size:0.9rem;color:var(--ink-secondary);white-space:pre-wrap;line-height:1.6;">${Utils.escapeHtml(n.body)}</p>`}
                    <div style="margin-top:auto;font-size:0.75rem;color:var(--ink-muted);">
                      Written ${Utils.formatShortDate(n.createdAt)}${n.openDate ? ` · For ${Utils.formatShortDate(n.openDate)}` : ''}
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>`
        : `<div class="empty-state">
            <div class="empty-state-title">Leave a kind note for future you</div>
            <div class="empty-state-desc">Write something you'd love to read at the end of your break or on a hard week next semester.</div>
          </div>`}
    `;

    container.querySelector('#fm-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#fm-title').value.trim();
      const body = container.querySelector('#fm-body').value.trim();
      if (!title || !body) return;
      Store.addFutureNote({
        title,
        body,
        kind: container.querySelector('#fm-kind').value,
        openDate: container.querySelector('#fm-open-date').value || ''
      });
      Toast.show('Saved for your future self.', 'soft-lavender');
    });

    const list = container.querySelector('#fm-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const peek = e.target.closest('[data-fm-peek]');
        if (peek) {
          peekedIds.add(peek.dataset.fmPeek);
          renderFutureMe(container);
          return;
        }
        const del = e.target.closest('[data-fm-del]');
        if (del) {
          Store.deleteFutureNote(del.dataset.fmDel);
          Toast.show('Note removed.');
        }
      });
    }
  }

  LifeOS.Views['brain-dump'] = renderBrainDump;
  LifeOS.Views.surprise = renderSurprise;
  LifeOS.Views.memories = renderMemories;
  LifeOS.Views.unfinished = renderUnfinished;
  LifeOS.Views['future-me'] = renderFutureMe;
})(window.LifeOS);
