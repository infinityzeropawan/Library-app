(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  const App = {
    init() {
      StudyPass.Store.init();
      this.applyTheme(StudyPass.Store.getTheme());
      this.bindGlobalEvents();
      this.refreshChrome();

      if (!global.location.hash) {
        const defaultRoute = StudyPass.Store.isLoggedIn() ? '#home' : '#login';
        global.history.replaceState(null, '', defaultRoute);
      }
      StudyPass.Router.render();
    },

    applyTheme(theme) {
      global.document.documentElement.setAttribute('data-theme', theme);
      const btn = global.document.getElementById('theme-toggle-btn');
      if (btn) {
        btn.innerHTML = StudyPass.Components.iconSvg(theme === 'dark' ? 'sun' : 'moon', 18);
        btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      }
    },

    refreshChrome(routeOverride) {
      const { Store, Utils, Components } = StudyPass;
      const loggedIn = Store.isLoggedIn();
      const route = routeOverride || global.location.hash || '#login';
      const student = Store.getCurrentStudent();
      const lib = Store.getCurrentLibrary();
      const prefs = student ? Store.getNotificationPrefs(student.id) : { announcements: true };
      const unreadAnns = prefs.announcements ? Utils.getUnreadAnnouncements(Store.getAnnouncements(), student) : [];
      const unreadSys = student ? Utils.buildSystemNotifications(student, Store).filter((n) => !n.read) : [];
      const totalUnread = unreadAnns.length + unreadSys.length;

      const layout = global.document.getElementById('app-layout');
      const hideStudentChrome = !loggedIn || route === '#login' || route === '#register';
      if (layout) {
        layout.classList.toggle('is-auth', hideStudentChrome);
      }

      const libNameEl = global.document.getElementById('header-lib-name');
      const libSubEl = global.document.getElementById('header-lib-sub');
      const sideLibName = global.document.getElementById('sidebar-lib-name');
      const sideLibSub = global.document.getElementById('sidebar-lib-sub');
      if (libNameEl) libNameEl.textContent = loggedIn && lib ? lib.shortName : 'Apex Study Hall';
      if (libSubEl) {
        libSubEl.textContent = loggedIn && lib ? `${lib.city} · Library Info` : '';
        libSubEl.classList.toggle('hidden', !loggedIn);
      }
      if (sideLibName) sideLibName.textContent = lib ? lib.shortName : 'Apex Study Hall';
      if (sideLibSub) sideLibSub.textContent = lib ? lib.city : 'Student Productivity OS';

      const sideCard = global.document.getElementById('sidebar-user-card');
      if (sideCard && student) {
        sideCard.innerHTML = `
          <div class="row gap-sm">
            ${Components.avatarHtml(student.name, 36, 'gold')}
            <div class="min-w-0 flex-1">
              <strong class="truncate" style="display:block">${Utils.escapeHtml(student.name)}</strong>
              <span style="opacity:0.75">${Utils.escapeHtml(student.section)} · Seat ${Utils.escapeHtml(student.seat || 'Pending')}</span>
            </div>
          </div>
        `;
      }

      const nav = global.document.getElementById('bottom-nav');
      if (nav) nav.classList.toggle('hidden', hideStudentChrome);

      const bellBtn = global.document.getElementById('header-bell-btn');
      const careerBtn = global.document.getElementById('header-career-btn');
      const badgeEl = global.document.getElementById('bell-unread-count');
      if (bellBtn) bellBtn.classList.toggle('hidden', hideStudentChrome);
      if (careerBtn) careerBtn.classList.toggle('hidden', hideStudentChrome);
      if (badgeEl) {
        badgeEl.textContent = String(totalUnread);
        badgeEl.classList.toggle('hidden', totalUnread === 0);
      }
    },

    updateActiveNav(route) {
      global.document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        const target = btn.dataset.navTab;
        const isActive =
          route === target ||
          (target === '#home' && (route === '#quiz' || route === '#updates' || route === '#register' || route === '#career' || route === '#research'));
        btn.classList.toggle('active', isActive);
      });

      global.document.querySelectorAll('[data-nav-link]').forEach((btn) => {
        const target = btn.dataset.navLink;
        const isActive = route === target || (target === '#career' && route === '#research');
        btn.classList.toggle('active', isActive);
      });
    },

    bindGlobalEvents() {
      global.addEventListener('hashchange', () => StudyPass.Router.render());

      global.document.addEventListener('click', (e) => {
        const navEl = e.target.closest('[data-nav], [data-nav-tab], [data-nav-link]');
        if (navEl) {
          const target = navEl.dataset.nav || navEl.dataset.navTab || navEl.dataset.navLink;
          if (target) StudyPass.Router.go(target);
        }
      });

      ['header-brand-btn', 'sidebar-brand-btn'].forEach((id) => {
        const el = global.document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            if (StudyPass.Store.isLoggedIn()) {
              StudyPass.Components.openLibraryInfoModal();
            } else {
              StudyPass.Router.go('#login');
            }
          });
        }
      });

      const themeBtn = global.document.getElementById('theme-toggle-btn');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          const next = StudyPass.Store.getTheme() === 'dark' ? 'light' : 'dark';
          StudyPass.Store.setTheme(next);
          this.applyTheme(next);
        });
      }

      const bellBtn = global.document.getElementById('header-bell-btn');
      if (bellBtn) {
        bellBtn.addEventListener('click', () => StudyPass.Router.go('#updates'));
      }
    },
  };

  StudyPass.App = App;

  global.document.addEventListener('DOMContentLoaded', () => App.init());
})(window);
