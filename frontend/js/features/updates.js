(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let filterMode = 'all'; // 'all' | 'system' | 'library' | 'news' | 'saved' | 'prefs'

  function renderUpdates(container) {
    const { Store, Utils, Components } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();
    const prefs = student ? Store.getNotificationPrefs(student.id) : {};
    const sysNotifs = student ? Utils.buildSystemNotifications(student, Store) : [];

    const allAnns = Store.getAnnouncements()
      .filter((a) => Utils.isAnnouncementForStudent(a, student))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const visibleAnns = allAnns.filter((a) => {
      if (filterMode === 'library') return a.category !== 'news';
      if (filterMode === 'news') return a.category === 'news';
      if (filterMode === 'saved') return student && (a.bookmarkedBy || []).includes(student.id);
      if (filterMode === 'all') return prefs.announcements !== false;
      return false;
    });

    const visibleSys =
      filterMode === 'all' || filterMode === 'system' ? sysNotifs : [];

    const unreadCount =
      (prefs.announcements !== false
        ? allAnns.filter((a) => student && !(a.readBy || []).includes(student.id)).length
        : 0) + sysNotifs.filter((n) => !n.read).length;

    const prefLabels = [
      ['goals', 'Goal Reminders', 'Daily checklist progress nudges'],
      ['revision', 'Revision Reminders', 'Spaced-repetition flashcards due today'],
      ['exams', 'Exam Countdown', 'Upcoming target exam alerts'],
      ['membership', 'Membership Expiry', 'Plan renewal & billing notices'],
      ['announcements', 'Library Announcements & News', 'Hall circulars & career news'],
      ['achievements', 'Achievement Milestones', 'Badges & streak milestones'],
      ['groups', 'Study Group Invites', 'Circle & live room invites'],
      ['account', 'Account & Security', 'Login & PIN security notices'],
    ];

    container.innerHTML = `
      <div class="stack">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h1 class="page-title">Notifications &amp; News</h1>
            <p class="muted text-sm">${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} · ${Utils.escapeHtml(lib.shortName)} &amp; Study OS.</p>
          </div>
          <div class="row gap-xs">
            ${
              unreadCount > 0 && student
                ? '<button type="button" class="btn btn-primary btn-sm" id="mark-all-notifs-read">Mark All Read</button>'
                : ''
            }
            <button type="button" class="btn btn-ghost btn-sm" data-nav="#home">Back</button>
          </div>
        </div>

        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${filterMode === 'all' ? 'active' : ''}" data-upd-filter="all">All (${visibleSys.length + allAnns.length})</button>
          <button type="button" class="pill-tab ${filterMode === 'system' ? 'active' : ''}" data-upd-filter="system">Reminders (${sysNotifs.length})</button>
          <button type="button" class="pill-tab ${filterMode === 'library' ? 'active' : ''}" data-upd-filter="library">${Utils.escapeHtml(lib.shortName)}</button>
          <button type="button" class="pill-tab ${filterMode === 'news' ? 'active' : ''}" data-upd-filter="news">Exam News</button>
          <button type="button" class="pill-tab ${filterMode === 'saved' ? 'active' : ''}" data-upd-filter="saved">Saved</button>
          <button type="button" class="pill-tab ${filterMode === 'prefs' ? 'active' : ''}" data-upd-filter="prefs">Preferences</button>
        </div>

        ${
          filterMode === 'prefs' && student
            ? `
          <div class="card stack">
            <h3 class="card-title">Notification Preferences</h3>
            <p class="muted text-xs">Choose which reminders and alerts appear in your bell badge &amp; feed.</p>
            <div class="list-divide">
              ${prefLabels
                .map(
                  ([key, title, desc]) => `
                <label class="history-row" style="cursor:pointer">
                  <div>
                    <strong>${title}</strong>
                    <p class="muted text-xs">${desc}</p>
                  </div>
                  <input type="checkbox" data-notif-pref="${key}" ${prefs[key] !== false ? 'checked' : ''} />
                </label>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : `
          ${
            visibleSys.length
              ? `<div class="stack" style="gap:8px">
                  ${visibleSys
                    .map(
                      (n) => `
                    <div class="card announcement-card ${!n.read ? 'is-unread' : ''}">
                      <div class="row-between">
                        <div class="row gap-xs">
                          ${!n.read ? '<span class="unread-dot"></span>' : ''}
                          <strong>${Utils.escapeHtml(n.title)}</strong>
                        </div>
                        <span class="badge badge-you">${Utils.escapeHtml(n.label)}</span>
                      </div>
                      <p class="text-sm mt-xs">${Utils.escapeHtml(n.message)}</p>
                      <div class="row-between mt-sm">
                        <button type="button" class="btn btn-ghost btn-sm" data-sys-open="${n.id}" data-sys-route="${n.route}">Open →</button>
                        ${!n.read ? `<button type="button" class="link-btn" data-sys-read="${n.id}">Mark Read</button>` : '<span class="muted text-xs">Read</span>'}
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : ''
          }

          ${
            visibleAnns.length
              ? `<div class="stack">
                  ${visibleAnns
                    .map((a) => {
                      const isRead = student ? (a.readBy || []).includes(student.id) : true;
                      const isSaved = student ? (a.bookmarkedBy || []).includes(student.id) : false;
                      return `
                      <div class="card announcement-card ${!isRead ? 'is-unread' : ''}">
                        <div class="row-between">
                          <button type="button" class="row gap-xs flex-1 text-left" style="background:none;border:0;padding:0" data-read-ann="${a.id}">
                            ${!isRead ? '<span class="unread-dot"></span>' : ''}
                            <strong>${Utils.escapeHtml(a.title)}</strong>
                          </button>
                          <button type="button" class="icon-btn-sm" data-bookmark-ann="${a.id}" aria-label="Bookmark update" style="color:${isSaved ? 'var(--amber)' : 'var(--muted)'}">
                            ${Components.iconSvg('bookmark', 16)}
                          </button>
                        </div>
                        <p class="text-sm mt-xs" data-read-ann="${a.id}">${Utils.escapeHtml(a.message)}</p>
                        <div class="row-between mt-sm">
                          <div class="row gap-xs">
                            <span class="badge ${a.category === 'news' ? 'badge-you' : 'badge-approved'}">${a.category === 'news' ? 'Exam / Career News' : 'Library Notice'}</span>
                            ${a.priority === 'urgent' ? '<span class="badge badge-rejected">Urgent</span>' : ''}
                          </div>
                          <span class="muted text-xs">${Utils.formatDateTime(a.createdAt)}</span>
                        </div>
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
              : !visibleSys.length
                ? Components.emptyState('All Caught Up', 'No notifications or updates match this filter.', 'bell')
                : ''
          }
        `
        }
      </div>
    `;

    container.querySelectorAll('[data-upd-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterMode = btn.dataset.updFilter;
        renderUpdates(container);
      });
    });

    container.querySelector('#mark-all-notifs-read')?.addEventListener('click', () => {
      if (!student) return;
      Store.markAllNotificationsRead(
        student.id,
        sysNotifs.map((n) => n.id)
      );
      Utils.showToast('All notifications marked read ✓');
      StudyPass.App.refreshChrome();
      renderUpdates(container);
    });

    container.querySelectorAll('[data-sys-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!student) return;
        Store.markNotificationIdRead(student.id, btn.dataset.sysRead);
        StudyPass.App.refreshChrome();
        renderUpdates(container);
      });
    });

    container.querySelectorAll('[data-sys-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (student) Store.markNotificationIdRead(student.id, btn.dataset.sysOpen);
        StudyPass.App.refreshChrome();
        StudyPass.Router.go(btn.dataset.sysRoute);
      });
    });

    container.querySelectorAll('[data-notif-pref]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (!student) return;
        Store.saveNotificationPrefs(student.id, { [cb.dataset.notifPref]: cb.checked });
        Utils.showToast('Notification preference saved ✓');
        StudyPass.App.refreshChrome();
      });
    });

    container.querySelectorAll('[data-read-ann]').forEach((el) => {
      el.addEventListener('click', () => {
        if (student) {
          Store.markAnnouncementRead(el.dataset.readAnn, student.id);
          StudyPass.App.refreshChrome();
          renderUpdates(container);
        }
      });
    });

    container.querySelectorAll('[data-bookmark-ann]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (student) {
          Store.toggleAnnouncementBookmark(btn.dataset.bookmarkAnn, student.id);
          Utils.showToast('Updated saved bookmarks');
          renderUpdates(container);
        }
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderUpdates = renderUpdates;
})(window);
