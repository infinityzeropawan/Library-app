(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let filterMode = 'all'; // 'all' | 'library' | 'news' | 'saved'

  function renderUpdates(container) {
    const { Store, Utils, Components } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();
    const all = Store.getAnnouncements();

    const visible = all
      .filter((a) => {
        if (!Utils.isAnnouncementForStudent(a, student)) return false;
        if (filterMode === 'library') return a.category !== 'news';
        if (filterMode === 'news') return a.category === 'news';
        if (filterMode === 'saved') return student && (a.bookmarkedBy || []).includes(student.id);
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">News &amp; Updates</h1>
            <p class="muted text-sm">${Utils.escapeHtml(lib.shortName)} notices + Exam &amp; Career alerts.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="#home">Back</button>
        </div>

        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${filterMode === 'all' ? 'active' : ''}" data-upd-filter="all">All Feed</button>
          <button type="button" class="pill-tab ${filterMode === 'library' ? 'active' : ''}" data-upd-filter="library">${Utils.escapeHtml(lib.shortName)}</button>
          <button type="button" class="pill-tab ${filterMode === 'news' ? 'active' : ''}" data-upd-filter="news">Exam &amp; Career News</button>
          <button type="button" class="pill-tab ${filterMode === 'saved' ? 'active' : ''}" data-upd-filter="saved">Saved</button>
        </div>

        ${
          visible.length
            ? `<div class="stack">
                ${visible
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
            : Components.emptyState('Nothing Here Yet', 'No news or notices match this filter.', 'bell')
        }
      </div>
    `;

    container.querySelectorAll('[data-upd-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterMode = btn.dataset.updFilter;
        renderUpdates(container);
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
