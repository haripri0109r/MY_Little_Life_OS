/* ==========================================================================
   My Little Life OS — Utility Helpers & Gentle Daily Copy
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  const DAILY_MESSAGES = [
    'Small, steady hours build big seasons. Leave room to breathe between them.',
    'You do not need to finish everything today to have a meaningful day.',
    'Rest is part of the plan, not a detour from it.',
    'One honest hour of focused curiosity beats five hours of anxious multitasking.',
    'Protect a little piece of today purely for enjoyment.',
    'Slow progress is still movement. Keep the pace humane.',
    'Pick three things that matter, do them gently, and let the rest be a bonus.',
    'Your leave is yours to shape — a blend of growth, curiosity, and quiet.',
    'Start small enough that beginning feels easy.',
    'Consistency grows where there is kindness, not pressure.',
    'Some days are for deep code; some days are for good sleep and a movie. Both count.',
    'Notice what energized you today, not only what you checked off.',
    'A calm plan beats a packed schedule every single time.',
    'Leave a little margin in your day for unexpected joy.'
  ];

  const RELAXATION_PROMPTS = [
    { id: 'r1', title: 'Make a warm drink and sit without your phone for 15 minutes', tag: 'Slow pause' },
    { id: 'r2', title: 'Watch one episode of a comfort series or start a film on your list', tag: 'Movies & series' },
    { id: 'r3', title: 'Put on a favourite album and take an unhurried evening walk', tag: 'Music & air' },
    { id: 'r4', title: 'Read 10 pages of something purely for fun — no notes required', tag: 'Reading' },
    { id: 'r5', title: 'Stretch your shoulders and neck for 8 quiet minutes', tag: 'Body care' },
    { id: 'r6', title: 'Cook or grab a snack you genuinely look forward to', tag: 'Treat yourself' },
    { id: 'r7', title: 'Listen to a new playlist while tidying just one small corner of your desk', tag: 'Fresh space' },
    { id: 'r8', title: 'Take a guilt-free 25-minute afternoon nap', tag: 'Deep rest' },
    { id: 'r9', title: 'Explore a random curiosity rabbit hole — art, design, or travel', tag: 'Explore' },
    { id: 'r10', title: 'Step outside at sunset and watch the light change for five minutes', tag: 'Unplug' }
  ];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    const d = date instanceof Date ? date : parseDateKey(date);
    if (!d || isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseDateKey(key) {
    if (!key) return null;
    if (key instanceof Date) return new Date(key.getFullYear(), key.getMonth(), key.getDate());
    const parts = String(key).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function todayKey() {
    return toDateKey(new Date());
  }

  function addDays(dateKey, offset) {
    const d = parseDateKey(dateKey) || new Date();
    d.setDate(d.getDate() + offset);
    return toDateKey(d);
  }

  function diffDays(startKey, endKey) {
    const a = parseDateKey(startKey);
    const b = parseDateKey(endKey);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }

  function getDateRange(startKey, endKey) {
    const start = parseDateKey(startKey);
    const end = parseDateKey(endKey);
    if (!start || !end || start > end) return [];
    const list = [];
    const cur = new Date(start);
    let guard = 0;
    while (cur <= end && guard < 180) {
      list.push(toDateKey(cur));
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
    return list;
  }

  function startOfWeek(dateKey) {
    const d = parseDateKey(dateKey) || new Date();
    const day = d.getDay(); // 0 = Sun, 1 = Mon
    const diff = day === 0 ? -6 : 1 - day; // Monday start
    d.setDate(d.getDate() + diff);
    return toDateKey(d);
  }

  function formatFullDate(dateKey) {
    const d = parseDateKey(dateKey) || new Date();
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function formatShortDate(dateKey) {
    if (!dateKey) return 'Anytime';
    const d = parseDateKey(dateKey);
    if (!d) return '';
    const today = todayKey();
    if (dateKey === today) return 'Today';
    if (dateKey === addDays(today, 1)) return 'Tomorrow';
    if (dateKey === addDays(today, -1)) return 'Yesterday';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatWeekdayShort(dateKey) {
    const d = parseDateKey(dateKey);
    return d ? d.toLocaleDateString(undefined, { weekday: 'short' }) : '';
  }

  function formatTime(timeStr) {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    if (isNaN(h) || isNaN(m)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${pad2(m)} ${ampm}`;
  }

  function formatDuration(mins) {
    const m = Number(mins);
    if (!m || m <= 0) return '';
    if (m < 60) return `${m}m`;
    const hrs = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  }

  function getGreeting(name) {
    const hour = new Date().getHours();
    let prefix = 'Good evening';
    if (hour < 5) prefix = 'Quiet late night';
    else if (hour < 12) prefix = 'Good morning';
    else if (hour < 17) prefix = 'Good afternoon';
    const cleanName = (name || '').trim();
    return cleanName ? `${prefix}, ${cleanName}` : prefix;
  }

  function getDailyMessage(dateKey = todayKey()) {
    const d = parseDateKey(dateKey) || new Date();
    const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    return DAILY_MESSAGES[seed % DAILY_MESSAGES.length];
  }

  function getLowEnergyVersion(task) {
    if (task.lowEnergyText && task.lowEnergyText.trim()) {
      return task.lowEnergyText.trim();
    }
    const openSub = (task.subtasks || []).find((s) => !s.done);
    if (openSub) {
      return `Tiny step: ${openSub.title}`;
    }
    const dur = Number(task.duration);
    if (dur && dur >= 45) {
      return `Gentle 10-min start: just open "${task.title}" and do the first tiny piece`;
    }
    return `5-min version: look over "${task.title}" without pressuring yourself to finish`;
  }

  function getNextRecurrenceDate(dateKey, recurrence) {
    const base = dateKey || todayKey();
    if (recurrence === 'daily') return addDays(base, 1);
    if (recurrence === 'weekly') return addDays(base, 7);
    if (recurrence === 'weekdays') {
      let next = addDays(base, 1);
      let guard = 0;
      while (guard < 7) {
        const day = parseDateKey(next).getDay();
        if (day !== 0 && day !== 6) return next;
        next = addDays(next, 1);
        guard++;
      }
      return next;
    }
    return null;
  }

  LifeOS.Utils = {
    DAILY_MESSAGES,
    RELAXATION_PROMPTS,
    uid,
    escapeHtml,
    pad2,
    toDateKey,
    parseDateKey,
    todayKey,
    addDays,
    diffDays,
    getDateRange,
    startOfWeek,
    formatFullDate,
    formatShortDate,
    formatWeekdayShort,
    formatTime,
    formatDuration,
    getGreeting,
    getDailyMessage,
    getLowEnergyVersion,
    getNextRecurrenceDate
  };
})(window.LifeOS);
