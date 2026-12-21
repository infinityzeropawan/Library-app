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
      const { Store, Utils } = StudyPass;
      const loggedIn = Store.isLoggedIn();
      const route = routeOverride || global.location.hash || '#login';
      const student = Store.getCurrentStudent();
      const lib = Store.getCurrentLibrary();
      const unread = Utils.getUnreadAnnouncements(Store.getAnnouncements(), student);

      const libNameEl = global.document.getElementById('header-lib-name');
      const libSubEl = global.document.getElementById('header-lib-sub');
      if (libNameEl) {
        libNameEl.textContent = loggedIn && lib ? lib.shortName : 'StudyPass';
      }
      if (libSubEl) {
        libSubEl.textContent = loggedIn && lib ? `${lib.city} · Library Info` : '';
        libSubEl.classList.toggle('hidden', !loggedIn);
      }

      const hideStudentChrome = !loggedIn || route === '#login';
      const nav = global.document.getElementById('bottom-nav');
      if (nav) {
        nav.classList.toggle('hidden', hideStudentChrome);
      }

      const bellBtn = global.document.getElementById('header-bell-btn');
      const badgeEl = global.document.getElementById('bell-unread-count');
      if (bellBtn) {
        bellBtn.classList.toggle('hidden', hideStudentChrome);
      }
      if (badgeEl) {
        badgeEl.textContent = String(unread.length);
        badgeEl.classList.toggle('hidden', unread.length === 0);
      }
    },

    updateActiveNav(route) {
      global.document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        const target = btn.dataset.navTab;
        const isActive =
          route === target ||
          (target === '#home' && (route === '#quiz' || route === '#updates' || route === '#register'));
        btn.classList.toggle('active', isActive);
      });
    },

    bindGlobalEvents() {
      global.addEventListener('hashchange', () => StudyPass.Router.render());

      global.document.addEventListener('click', (e) => {
        const navEl = e.target.closest('[data-nav]');
        if (navEl) {
          StudyPass.Router.go(navEl.dataset.nav);
          return;
        }

        const tabEl = e.target.closest('[data-nav-tab]');
        if (tabEl) {
          StudyPass.Router.go(tabEl.dataset.navTab);
        }
      });

      const brandBtn = global.document.getElementById('header-brand-btn');
      if (brandBtn) {
        brandBtn.addEventListener('click', () => {
          if (StudyPass.Store.isLoggedIn()) {
            StudyPass.Components.openLibraryInfoModal();
          } else {
            StudyPass.Router.go('#login');
          }
        });
      }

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
