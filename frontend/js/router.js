(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function cleanupActiveViews() {
    const F = StudyPass.Features;
    if (F.stopScanCamera) F.stopScanCamera();
    if (F.stopTimerTicker) F.stopTimerTicker();
    if (F.stopQuizTimer) F.stopQuizTimer();
    if (F.stopCareerRenderer) F.stopCareerRenderer();
  }

  const Router = {
    go(hash) {
      if (global.location.hash === hash) {
        this.render();
      } else {
        global.location.hash = hash;
      }
    },

    render() {
      const container = global.document.getElementById('app-view');
      if (!container) return;

      cleanupActiveViews();

      const { Store, Features, App } = StudyPass;
      const loggedIn = Store.isLoggedIn();
      let route = global.location.hash || (loggedIn ? '#home' : '#login');

      if (!loggedIn && route !== '#login' && route !== '#register') {
        route = '#login';
        global.history.replaceState(null, '', '#login');
      } else if (loggedIn && route === '#login') {
        route = '#home';
        global.history.replaceState(null, '', '#home');
      }

      const map = {
        '#login': Features.renderLogin,
        '#home': Features.renderHome,
        '#scan': Features.renderScan,
        '#timer': Features.renderTimer,
        '#leaderboard': Features.renderLeaderboard,
        '#profile': Features.renderProfile,
        '#quiz': Features.renderQuiz,
        '#vault': Features.renderVault,
        '#updates': Features.renderUpdates,
        '#notifications': Features.renderUpdates,
        '#register': Features.renderRegister,
        '#career': Features.renderCareer,
        '#research': Features.renderResearch,
        '#community': Features.renderCommunity,
      };

      const renderFn = map[route] || (loggedIn ? Features.renderHome : Features.renderLogin);
      container.classList.remove('view-enter');
      renderFn(container);
      void container.offsetWidth;
      container.classList.add('view-enter');

      App.refreshChrome(route);
      App.updateActiveNav(route);
      container.scrollTop = 0;
    },
  };

  StudyPass.Router = Router;
})(window);
