/* ==========================================================================
   My Little Life OS — Gentle Toasts & Completion Sparkles
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  function showToast(message, tone = 'default') {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = `toast ${tone !== 'default' ? tone : ''}`;
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 220ms ease';
      setTimeout(() => el.remove(), 230);
    }, 2900);
  }

  function celebrate(anchorEl) {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#7c9a84', '#9180ab', '#c78b8b', '#c59b74', '#7b96a8'];

    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span');
      p.className = 'sparkle-particle';
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() * 0.35 - 0.17);
      const dist = 22 + Math.random() * 24;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 680);
    }
  }

  LifeOS.Toast = {
    show: showToast,
    celebrate
  };
})(window.LifeOS);
