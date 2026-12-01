/* ==========================================================================
   My Little Life OS — Persistent LocalStorage State Engine
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  const STORAGE_KEY = 'my_little_life_os_v1';
  const listeners = new Set();
  let state = null;
  let backendOnline = false;
  let isSyncing = false;

  async function syncWithBackend() {
    if (!LifeOS.Api || isSyncing) return;
    isSyncing = true;
    try {
      const [categories, tasks, brainDump, dsaLogs] = await Promise.all([
        LifeOS.Api.getCategories(),
        LifeOS.Api.getTasks(),
        LifeOS.Api.getBrainDump(),
        LifeOS.Api.getDsaLogs()
      ]);
      const s = getState();
      if (Array.isArray(categories) && categories.length) {
        s.categories = categories;
      }
      if (Array.isArray(tasks)) {
        s.tasks = tasks.map(normalizeServerTask);
      }
      if (Array.isArray(brainDump)) {
        s.brainDump = brainDump;
      }
      if (Array.isArray(dsaLogs)) {
        s.dsaLogs = dsaLogs;
      }
      backendOnline = true;
      save(true);
    } catch (err) {
      backendOnline = false;
      console.warn('Backend unavailable, using localStorage fallback:', err.message);
    } finally {
      isSyncing = false;
    }
  }

  function normalizeServerTask(t) {
    return {
      ...t,
      plannedDate: t.plannedDate || '',
      startTime: t.startTime || '',
      duration: t.duration ?? '',
      deadline: t.deadline || '',
      notes: t.notes || '',
      lowEnergyText: t.lowEnergyText || '',
      leaveGoalId: t.leaveGoalId || '',
      completedAt: t.completedAt || '',
      subtasks: Array.isArray(t.subtasks) ? t.subtasks : []
    };
  }

  function toTaskPayload(task) {
    return {
      title: task.title,
      categoryId: task.categoryId || null,
      activity: task.activity || '',
      priority: task.priority || 'medium',
      status: task.status || 'not_started',
      plannedDate: task.plannedDate || null,
      startTime: task.startTime || '',
      duration: task.duration ? Number(task.duration) : null,
      deadline: task.deadline || null,
      notes: task.notes || '',
      lowEnergyText: task.lowEnergyText || '',
      isBig3: Boolean(task.isBig3),
      recurrence: task.recurrence || 'none',
      leaveGoalId: task.leaveGoalId || '',
      order: task.order ?? 0,
      subtasks: Array.isArray(task.subtasks) ? task.subtasks : []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = hydrateState(parsed);
        return state;
      }
    } catch (err) {
      console.warn('Could not load LifeOS state, starting fresh:', err);
    }
    state = LifeOS.Defaults.createEmptyState();
    save(false);
    return state;
  }

  function hydrateState(parsed) {
    const base = LifeOS.Defaults.createEmptyState();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      leavePlan: { ...base.leavePlan, ...(parsed.leavePlan || {}) },
      categories: Array.isArray(parsed.categories) && parsed.categories.length
        ? parsed.categories
        : base.categories,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      brainDump: Array.isArray(parsed.brainDump) ? parsed.brainDump : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      futureMe: Array.isArray(parsed.futureMe) ? parsed.futureMe : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : base.habits,
      dsaLogs: Array.isArray(parsed.dsaLogs) ? parsed.dsaLogs : [],
      learningLogs: Array.isArray(parsed.learningLogs) ? parsed.learningLogs : []
    };
  }

  function save(notify = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to persist state to localStorage:', err);
    }
    if (notify) {
      listeners.forEach((fn) => {
        try { fn(state); } catch (e) { console.error(e); }
      });
    }
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  /* ---- Helpers ---- */
  function getCategory(catId) {
    const cats = getState().categories;
    return cats.find((c) => c.id === catId) || cats[0];
  }

  function getSwatch(swatchId) {
    return (
      LifeOS.Defaults.CATEGORY_SWATCHES.find((s) => s.id === swatchId) ||
      LifeOS.Defaults.CATEGORY_SWATCHES[0]
    );
  }

  function getCategoryStyle(catId) {
    const cat = getCategory(catId);
    return getSwatch(cat ? cat.swatch : 'lavender');
  }

  /* ---- Tasks ---- */
  function getTasks() {
    return [...getState().tasks].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  function getBig3ForDate(dateKey) {
    return getTasks().filter((t) => t.plannedDate === dateKey && t.isBig3);
  }

  function addTask(data) {
    const s = getState();
    const { uid, todayKey } = LifeOS.Utils;
    const plannedDate = data.plannedDate !== undefined ? data.plannedDate : todayKey();
    let isBig3 = Boolean(data.isBig3);

    if (isBig3 && plannedDate && getBig3ForDate(plannedDate).length >= 3) {
      isBig3 = false;
    }

    const maxOrder = s.tasks.reduce((m, t) => Math.max(m, t.order ?? 0), -1);
    const task = {
      id: uid('t'),
      title: (data.title || '').trim(),
      categoryId: data.categoryId || s.categories[0]?.id || 'cat_career',
      activity: data.activity || '',
      priority: data.priority || 'medium',
      plannedDate,
      startTime: data.startTime || '',
      duration: data.duration ? Number(data.duration) : '',
      status: data.status || 'not_started',
      isBig3,
      recurrence: data.recurrence || 'none',
      deadline: data.deadline || '',
      notes: data.notes || '',
      lowEnergyText: data.lowEnergyText || '',
      subtasks: Array.isArray(data.subtasks) ? data.subtasks : [],
      leaveGoalId: data.leaveGoalId || '',
      order: maxOrder + 1,
      createdAt: todayKey(),
      completedAt: data.status === 'completed' ? todayKey() : ''
    };
    s.tasks.push(task);
    save();

    if (LifeOS.Api) {
      const tempId = task.id;
      LifeOS.Api.createTask(toTaskPayload(task))
        .then((saved) => {
          backendOnline = true;
          const idx = s.tasks.findIndex((t) => t.id === tempId);
          if (idx !== -1) s.tasks[idx] = normalizeServerTask(saved);
          save();
        })
        .catch((err) => {
          console.warn('API createTask failed:', err.message);
        });
    }
    return task;
  }

  function updateTask(id, patch) {
    const s = getState();
    const idx = s.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return { ok: false };
    const existing = s.tasks[idx];
    const targetDate = patch.plannedDate !== undefined ? patch.plannedDate : existing.plannedDate;

    // Enforce max 3 Big 3 tasks per day
    if (patch.isBig3 === true && (!existing.isBig3 || targetDate !== existing.plannedDate)) {
      const currentBig3 = s.tasks.filter(
        (t) => t.id !== id && t.plannedDate === targetDate && t.isBig3
      );
      if (currentBig3.length >= 3) {
        return { ok: false, reason: 'big3_limit' };
      }
    }

    const wasCompleted = existing.status === 'completed';
    const nextStatus = patch.status !== undefined ? patch.status : existing.status;
    let completedAt = existing.completedAt;
    if (!wasCompleted && nextStatus === 'completed') {
      completedAt = LifeOS.Utils.todayKey();
    } else if (nextStatus !== 'completed') {
      completedAt = '';
    }

    const updated = { ...existing, ...patch, completedAt };
    s.tasks[idx] = updated;

    // Sync linked Leave Goal progress gently when completion toggles
    if (updated.leaveGoalId && wasCompleted !== (nextStatus === 'completed')) {
      const goal = (s.leavePlan.goals || []).find((g) => g.id === updated.leaveGoalId);
      if (goal) {
        const delta = nextStatus === 'completed' ? 1 : -1;
        goal.currentCount = Math.max(0, Math.min(goal.targetCount, (goal.currentCount || 0) + delta));
        goal.done = goal.currentCount >= goal.targetCount;
      }
    }

    // Spawn next recurring task gently when transitioning to completed
    if (!wasCompleted && nextStatus === 'completed' && updated.recurrence && updated.recurrence !== 'none') {
      const nextDate = LifeOS.Utils.getNextRecurrenceDate(updated.plannedDate || LifeOS.Utils.todayKey(), updated.recurrence);
      if (nextDate) {
        const alreadySpawned = s.tasks.some(
          (t) => t.title === updated.title && t.plannedDate === nextDate && t.status !== 'completed'
        );
        if (!alreadySpawned) {
          const maxOrder = s.tasks.reduce((m, t) => Math.max(m, t.order ?? 0), -1);
          s.tasks.push({
            ...updated,
            id: LifeOS.Utils.uid('t'),
            plannedDate: nextDate,
            status: 'not_started',
            isBig3: false,
            completedAt: '',
            createdAt: LifeOS.Utils.todayKey(),
            subtasks: (updated.subtasks || []).map((st) => ({
              ...st,
              id: LifeOS.Utils.uid('st'),
              done: false
            })),
            order: maxOrder + 1
          });
        }
      }
    }

    save();

    if (LifeOS.Api) {
      LifeOS.Api.updateTask(id, toTaskPayload(updated))
        .then((saved) => {
          backendOnline = true;
          const i = s.tasks.findIndex((t) => t.id === id);
          if (i !== -1) s.tasks[i] = normalizeServerTask(saved);
          // Refresh tasks if a recurring task was spawned on the server
          if (!wasCompleted && nextStatus === 'completed' && updated.recurrence && updated.recurrence !== 'none') {
            return LifeOS.Api.getTasks().then((all) => {
              s.tasks = all.map(normalizeServerTask);
              save();
            });
          }
          save();
        })
        .catch((err) => {
          console.warn('API updateTask failed:', err.message);
        });
    }
    return { ok: true, task: updated };
  }

  function toggleTaskComplete(id) {
    const task = getState().tasks.find((t) => t.id === id);
    if (!task) return null;
    const nextStatus = task.status === 'completed' ? 'not_started' : 'completed';
    const res = updateTask(id, { status: nextStatus });
    return res.ok ? res.task : null;
  }

  function toggleBig3(id) {
    const task = getState().tasks.find((t) => t.id === id);
    if (!task) return { ok: false };
    const dateKey = task.plannedDate || LifeOS.Utils.todayKey();
    return updateTask(id, { isBig3: !task.isBig3, plannedDate: dateKey });
  }

  function toggleSubtask(taskId, subtaskId) {
    const s = getState();
    const task = s.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.subtasks = (task.subtasks || []).map((st) =>
      st.id === subtaskId ? { ...st, done: !st.done } : st
    );
    save();

    if (LifeOS.Api) {
      LifeOS.Api.toggleSubtask(taskId, subtaskId)
        .then((saved) => {
          const i = s.tasks.findIndex((t) => t.id === taskId);
          if (i !== -1) s.tasks[i] = normalizeServerTask(saved);
          save();
        })
        .catch((err) => console.warn('API toggleSubtask failed:', err.message));
    }
  }

  function deleteTask(id) {
    const s = getState();
    s.tasks = s.tasks.filter((t) => t.id !== id);
    save();

    if (LifeOS.Api) {
      LifeOS.Api.deleteTask(id).catch((err) => console.warn('API deleteTask failed:', err.message));
    }
  }

  function reorderTasks(draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const ordered = getTasks();
    const fromIdx = ordered.findIndex((t) => t.id === draggedId);
    const toIdx = ordered.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    ordered.forEach((t, i) => {
      t.order = i;
    });
    getState().tasks = ordered;
    save();

    if (LifeOS.Api) {
      LifeOS.Api.reorderTasks(ordered.map((t) => t.id))
        .catch((err) => console.warn('API reorderTasks failed:', err.message));
    }
  }

  function getUnfinishedTasks() {
    const today = LifeOS.Utils.todayKey();
    return getTasks().filter(
      (t) => t.status !== 'completed' && t.plannedDate && t.plannedDate < today
    );
  }

  /* ---- Categories ---- */
  function addCategory(name, swatch = 'lavender', activities = []) {
    const s = getState();
    const cat = {
      id: LifeOS.Utils.uid('cat'),
      name: name.trim(),
      swatch,
      activities: activities.filter(Boolean)
    };
    s.categories.push(cat);
    save();

    if (LifeOS.Api) {
      const tempId = cat.id;
      LifeOS.Api.createCategory({ name: cat.name, swatch: cat.swatch, activities: cat.activities })
        .then((saved) => {
          const idx = s.categories.findIndex((c) => c.id === tempId);
          if (idx !== -1) s.categories[idx] = saved;
          save();
        })
        .catch((err) => console.warn('API createCategory failed:', err.message));
    }
    return cat;
  }

  function updateCategory(catId, patch) {
    const s = getState();
    const cat = s.categories.find((c) => c.id === catId);
    if (!cat) return;
    Object.assign(cat, patch);
    save();

    if (LifeOS.Api) {
      LifeOS.Api.updateCategory(catId, { name: cat.name, swatch: cat.swatch, activities: cat.activities })
        .catch((err) => console.warn('API updateCategory failed:', err.message));
    }
  }

  function addActivityToCategory(catId, activityName) {
    const clean = (activityName || '').trim();
    if (!clean) return;
    const cat = getState().categories.find((c) => c.id === catId);
    if (!cat) return;
    if (!cat.activities.includes(clean)) {
      cat.activities.push(clean);
      save();
      if (LifeOS.Api) {
        LifeOS.Api.addCategoryActivity(catId, clean)
          .catch((err) => console.warn('API addCategoryActivity failed:', err.message));
      }
    }
  }

  function removeActivityFromCategory(catId, activityName) {
    const cat = getState().categories.find((c) => c.id === catId);
    if (!cat) return;
    cat.activities = cat.activities.filter((a) => a !== activityName);
    save();
    if (LifeOS.Api) {
      LifeOS.Api.removeCategoryActivity(catId, activityName)
        .catch((err) => console.warn('API removeCategoryActivity failed:', err.message));
    }
  }

  function deleteCategory(catId) {
    const s = getState();
    if (s.categories.length <= 1) return false;
    s.categories = s.categories.filter((c) => c.id !== catId);
    const fallbackId = s.categories[0].id;
    s.tasks.forEach((t) => {
      if (t.categoryId === catId) t.categoryId = fallbackId;
    });
    save();
    if (LifeOS.Api) {
      LifeOS.Api.deleteCategory(catId)
        .catch((err) => console.warn('API deleteCategory failed:', err.message));
    }
    return true;
  }

  /* ---- Leave Planning Mode ---- */
  function updateLeavePlan(patch) {
    const s = getState();
    s.leavePlan = { ...s.leavePlan, ...patch };
    save();
  }

  function addLeaveGoal(goal) {
    const s = getState();
    const item = {
      id: LifeOS.Utils.uid('goal'),
      title: goal.title.trim(),
      categoryId: goal.categoryId || s.categories[0]?.id || 'cat_career',
      targetCount: Math.max(1, Number(goal.targetCount) || 1),
      currentCount: 0,
      done: false
    };
    s.leavePlan.goals.push(item);
    save();
    return item;
  }

  function updateLeaveGoal(goalId, patch) {
    const s = getState();
    const g = s.leavePlan.goals.find((item) => item.id === goalId);
    if (!g) return;
    Object.assign(g, patch);
    if (patch.currentCount !== undefined) {
      g.currentCount = Math.max(0, Math.min(g.targetCount, Number(patch.currentCount)));
      g.done = g.currentCount >= g.targetCount;
    }
    if (patch.done === true && g.currentCount < g.targetCount) {
      g.currentCount = g.targetCount;
    }
    save();
  }

  function deleteLeaveGoal(goalId) {
    const s = getState();
    s.leavePlan.goals = s.leavePlan.goals.filter((g) => g.id !== goalId);
    save();
  }

  function toggleFreeDay(dateKey) {
    const s = getState();
    const set = new Set(s.leavePlan.freeDays || []);
    if (set.has(dateKey)) set.delete(dateKey);
    else set.add(dateKey);
    s.leavePlan.freeDays = Array.from(set).sort();
    save();
    return set.has(dateKey);
  }

  /* ---- Brain Dump ---- */
  function addBrainDump(text, tag = 'Thought') {
    const s = getState();
    const item = {
      id: LifeOS.Utils.uid('bd'),
      text: text.trim(),
      tag,
      createdAt: LifeOS.Utils.todayKey()
    };
    s.brainDump.unshift(item);
    save();

    if (LifeOS.Api) {
      const tempId = item.id;
      LifeOS.Api.createBrainDump({ text: item.text, tag: item.tag })
        .then((saved) => {
          const idx = s.brainDump.findIndex((b) => b.id === tempId);
          if (idx !== -1) s.brainDump[idx] = saved;
          save();
        })
        .catch((err) => console.warn('API createBrainDump failed:', err.message));
    }
    return item;
  }

  function deleteBrainDump(id) {
    const s = getState();
    s.brainDump = s.brainDump.filter((b) => b.id !== id);
    save();

    if (LifeOS.Api) {
      LifeOS.Api.deleteBrainDump(id)
        .catch((err) => console.warn('API deleteBrainDump failed:', err.message));
    }
  }

  /* ---- Leave Memories ---- */
  function saveMemory(entry) {
    const s = getState();
    const date = entry.date || LifeOS.Utils.todayKey();
    const idx = s.memories.findIndex((m) => m.date === date);
    const record = {
      id: idx >= 0 ? s.memories[idx].id : LifeOS.Utils.uid('mem'),
      date,
      vibe: entry.vibe || 'Calm & steady',
      accomplished: (entry.accomplished || '').trim(),
      enjoyed: (entry.enjoyed || '').trim(),
      learned: (entry.learned || '').trim()
    };
    if (idx >= 0) s.memories[idx] = record;
    else s.memories.unshift(record);
    s.memories.sort((a, b) => (b.date > a.date ? 1 : -1));
    save();
    return record;
  }

  function deleteMemory(id) {
    const s = getState();
    s.memories = s.memories.filter((m) => m.id !== id);
    save();
  }

  /* ---- Future Me ---- */
  function addFutureNote(note) {
    const s = getState();
    const record = {
      id: LifeOS.Utils.uid('fm'),
      kind: note.kind || 'letter',
      title: note.title.trim(),
      body: note.body.trim(),
      openDate: note.openDate || '',
      createdAt: LifeOS.Utils.todayKey()
    };
    s.futureMe.unshift(record);
    save();
    return record;
  }

  function deleteFutureNote(id) {
    const s = getState();
    s.futureMe = s.futureMe.filter((n) => n.id !== id);
    save();
  }

  /* ---- Insights: Habits, DSA, Learning ---- */
  function toggleHabitDay(habitId, dateKey = LifeOS.Utils.todayKey()) {
    const s = getState();
    const habit = s.habits.find((h) => h.id === habitId);
    if (!habit) return;
    habit.logs = habit.logs || {};
    if (habit.logs[dateKey]) delete habit.logs[dateKey];
    else habit.logs[dateKey] = true;
    save();
  }

  function addHabit(name, categoryId = 'cat_health') {
    const s = getState();
    s.habits.push({
      id: LifeOS.Utils.uid('hab'),
      name: name.trim(),
      categoryId,
      logs: {}
    });
    save();
  }

  function deleteHabit(habitId) {
    const s = getState();
    s.habits = s.habits.filter((h) => h.id !== habitId);
    save();
  }

  function addDsaLog(entry) {
    const s = getState();
    const item = {
      id: LifeOS.Utils.uid('dsa'),
      title: entry.title.trim(),
      topic: entry.topic || 'General',
      platform: entry.platform || 'NeetCode 150',
      difficulty: entry.difficulty || 'Medium',
      date: entry.date || LifeOS.Utils.todayKey()
    };
    s.dsaLogs.unshift(item);
    save();

    if (LifeOS.Api) {
      const tempId = item.id;
      LifeOS.Api.createDsaLog({
        title: item.title,
        topic: item.topic,
        platform: item.platform,
        difficulty: item.difficulty,
        date: item.date
      })
        .then((saved) => {
          const idx = s.dsaLogs.findIndex((d) => d.id === tempId);
          if (idx !== -1) s.dsaLogs[idx] = saved;
          save();
        })
        .catch((err) => console.warn('API createDsaLog failed:', err.message));
    }
  }

  function deleteDsaLog(id) {
    const s = getState();
    s.dsaLogs = s.dsaLogs.filter((d) => d.id !== id);
    save();

    if (LifeOS.Api) {
      LifeOS.Api.deleteDsaLog(id)
        .catch((err) => console.warn('API deleteDsaLog failed:', err.message));
    }
  }

  function addLearningLog(entry) {
    const s = getState();
    s.learningLogs.unshift({
      id: LifeOS.Utils.uid('ll'),
      topic: entry.topic.trim(),
      minutes: Math.max(5, Number(entry.minutes) || 30),
      categoryId: entry.categoryId || 'cat_career',
      date: entry.date || LifeOS.Utils.todayKey()
    });
    save();
  }

  function deleteLearningLog(id) {
    const s = getState();
    s.learningLogs = s.learningLogs.filter((l) => l.id !== id);
    save();
  }

  /* ---- Settings, Demo Mode & Backup ---- */
  function updateSettings(patch) {
    const s = getState();
    s.settings = { ...s.settings, ...patch };
    save();
  }

  function toggleLowEnergy() {
    const s = getState();
    s.settings.lowEnergyMode = !s.settings.lowEnergyMode;
    save();
    return s.settings.lowEnergyMode;
  }

  function loadDemoData() {
    state = LifeOS.Defaults.buildDemoDataset();
    save();
  }

  function clearToFreshSpace() {
    const userName = getState().settings.userName;
    state = LifeOS.Defaults.createEmptyState();
    state.settings.userName = userName;
    save();
  }

  function exportJson() {
    return JSON.stringify(getState(), null, 2);
  }

  function importJson(raw) {
    const parsed = JSON.parse(raw);
    state = hydrateState(parsed);
    save();
    return true;
  }

  LifeOS.Store = {
    load,
    syncWithBackend,
    isBackendOnline: () => backendOnline,
    getState,
    subscribe,
    getCategory,
    getSwatch,
    getCategoryStyle,
    getTasks,
    getBig3ForDate,
    getUnfinishedTasks,
    addTask,
    updateTask,
    toggleTaskComplete,
    toggleBig3,
    toggleSubtask,
    deleteTask,
    reorderTasks,
    addCategory,
    updateCategory,
    addActivityToCategory,
    removeActivityFromCategory,
    deleteCategory,
    updateLeavePlan,
    addLeaveGoal,
    updateLeaveGoal,
    deleteLeaveGoal,
    toggleFreeDay,
    addBrainDump,
    deleteBrainDump,
    saveMemory,
    deleteMemory,
    addFutureNote,
    deleteFutureNote,
    toggleHabitDay,
    addHabit,
    deleteHabit,
    addDsaLog,
    deleteDsaLog,
    addLearningLog,
    deleteLearningLog,
    updateSettings,
    toggleLowEnergy,
    loadDemoData,
    clearToFreshSpace,
    exportJson,
    importJson
  };
})(window.LifeOS);

