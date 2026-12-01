/* ==========================================================================
   My Little Life OS — Main Application Router & Shell Controller
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  let currentRoute = 'dashboard';

  const ROUTE_TITLES = {
    dashboard: 'My Space',
    leave: 'Plan My Leave',
    tasks: 'Smart Tasks',
    schedule: 'Daily, Weekly & Calendar',
    insights: 'Progress & Insights',
    'brain-dump': 'Brain Dump',
    unfinished: 'Unfinished Business',
    surprise: 'Surprise Me',
    memories: 'Leave Memories',
    'future-me': 'Future Me'
  };

  function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('open');
  }

  function updateChrome() {
    const { Store, Utils } = LifeOS;
    const state = Store.getState();
    const activeTasks = state.tasks.filter((t) => t.status !== 'completed').length;
    const dumpCount = (state.brainDump || []).length;
    const unfinishedCount = Store.getUnfinishedTasks().length;

    const tasksBadge = document.getElementById('nav-tasks-count');
    if (tasksBadge) tasksBadge.textContent = String(activeTasks);

    const dumpBadge = document.getElementById('nav-dump-count');
    if (dumpBadge) dumpBadge.textContent = String(dumpCount);

    const ufBadge = document.getElementById('nav-unfinished-count');
    if (ufBadge) {
      ufBadge.textContent = String(unfinishedCount);
      ufBadge.style.display = unfinishedCount > 0 ? 'inline-flex' : 'none';
    }

    // Low-energy toggle state
    const isLow = Boolean(state.settings.lowEnergyMode);
    document.body.dataset.lowEnergy = String(isLow);
    const toggleBtn = document.getElementById('low-energy-toggle');
    if (toggleBtn) toggleBtn.classList.toggle('active', isLow);

    // Topbar date & route label
    const dateLabel = document.getElementById('topbar-date-label');
    if (dateLabel) {
      dateLabel.textContent = `${ROUTE_TITLES[currentRoute] || 'My Space'} · ${Utils.formatFullDate(Utils.todayKey())}`;
    }

    // Active nav item highlight
    document.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.route === currentRoute);
    });
  }

  function renderCurrentView() {
    const { Store, Views, Toast } = LifeOS;
    const main = document.getElementById('main-content');
    if (!main) return;

    const state = Store.getState();
    updateChrome();

    // Create banners + view root cleanly
    main.innerHTML = '';

    if (state.settings.lowEnergyMode) {
      const banner = document.createElement('div');
      banner.className = 'low-energy-banner';
      banner.innerHTML = `
        <span>🌙 <strong>Low-Energy Mode is on.</strong> Showing smaller, gentler versions of your tasks — tiny steps count today.</span>
        <button class="btn btn-ghost btn-sm" type="button" id="banner-exit-low" style="color:var(--sage-deep);">Turn off</button>
      `;
      banner.querySelector('#banner-exit-low').addEventListener('click', () => {
        Store.toggleLowEnergy();
        Toast.show('Returned to normal mode.');
      });
      main.appendChild(banner);
    }

    if (state.settings.demoMode) {
      const demo = document.createElement('div');
      demo.className = 'demo-banner';
      demo.innerHTML = `
        <span>✨ Viewing optional sample leave data so you can explore everything freely.</span>
        <button class="btn btn-soft btn-sm" type="button" id="banner-clear-demo">Clear sample data &amp; start fresh</button>
      `;
      demo.querySelector('#banner-clear-demo').addEventListener('click', () => {
        Store.clearToFreshSpace();
        Toast.show('Cleared sample data — your fresh space is ready.', 'soft-sage');
      });
      main.appendChild(demo);
    }

    const viewHost = document.createElement('div');
    viewHost.id = 'view-host';
    main.appendChild(viewHost);

    const viewFn = Views[currentRoute] || Views.dashboard;
    if (typeof viewFn === 'function') {
      viewFn(viewHost);
    }
  }

  function navigate(route) {
    if (!LifeOS.Views[route]) route = 'dashboard';
    currentRoute = route;
    closeMobileSidebar();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    const { Store, Modal, Toast } = LifeOS;
    Store.load();
    if (typeof Store.syncWithBackend === 'function') {
      Store.syncWithBackend();
    }

    // Sidebar navigation
    document.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.route));
    });

    // Mobile sidebar drawer
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (mobileBtn && sidebar && backdrop) {
      mobileBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        backdrop.classList.toggle('open');
      });
      backdrop.addEventListener('click', closeMobileSidebar);
    }

    // Low-Energy Mode toggle
    document.getElementById('low-energy-toggle')?.addEventListener('click', () => {
      const on = Store.toggleLowEnergy();
      Toast.show(
        on ? 'Low-Energy Mode on — showing tiny, kind steps.' : 'Low-Energy Mode off.',
        on ? 'soft-sage' : 'default'
      );
    });

    // Global buttons
    document.getElementById('global-add-task-btn')?.addEventListener('click', () => {
      Modal.openTaskModal();
    });

    document.getElementById('quick-surprise-btn')?.addEventListener('click', () => {
      navigate('surprise');
    });

    document.getElementById('open-categories-btn')?.addEventListener('click', () => {
      closeMobileSidebar();
      Modal.openCategoriesModal();
    });

    document.getElementById('open-settings-btn')?.addEventListener('click', () => {
      closeMobileSidebar();
      Modal.openSettingsModal();
    });

    // Gentle keyboard shortcut: press 'n' outside inputs to create a task
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        Modal.openTaskModal();
      }
    });

    // Re-render smoothly whenever persistent store updates
    Store.subscribe(() => {
      renderCurrentView();
    });

    renderCurrentView();
  }

  LifeOS.App = {
    navigate
  };

  document.addEventListener('DOMContentLoaded', init);
})(window.LifeOS);
