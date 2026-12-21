(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function iconSvg(name, size = 20) {
    const icons = {
      home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
      qr: '<path d="M3 3h7v7H3zm2 2v3h3V5zm9-2h7v7h-7zm2 2v3h3V5zM3 14h7v7H3zm2 2v3h3v-3zm11-2h2v2h-2zm3 0h2v2h-2zm-3 3h2v4h-2zm3 2h2v2h-2zm-6-3h2v5h-2z"/>',
      timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 3h6M12 3v2"/>',
      trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a2 2 0 0 0-2 2v1a3 3 0 0 0 3 3h2M17 6h3a2 2 0 0 1 2 2v1a3 3 0 0 1-3 3h-2"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
      bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0"/>',
      flame: '<path d="M12 2c1.5 3 4 4.8 4 8a4 4 0 1 1-8 0c0-2 1-3.6 2-5 0 2 1.2 2.8 2 3 0-2.2 0-4 0-6z"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/>',
      moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      shield: '<path d="M12 2 4 5v6c0 5 3.5 9.5 8 11 4.5-1.5 8-6 8-11V5z"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      star: '<path d="m12 2 3 6 6.6 1-4.8 4.6 1.1 6.4L12 17l-5.9 3 1.1-6.4L2.4 9 9 8z"/>',
      bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
      trash: '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      chevron: '<path d="m9 18 6-6-6-6"/>',
      wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5z"/>',
      seat: '<path d="M6 12V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6M4 12h16v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM7 18v2M17 18v2"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
      chart: '<path d="M3 3v18h18M9 17V9M14 17V5M19 17v-4"/>',
      building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18zM6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4"/>',
      music: '<path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/>',
      bookmark: '<path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
      research: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v-2H6.5A2.5 2.5 0 0 1 4 14.5v-15A2.5 2.5 0 0 1 6.5 3H18a2.5 2.5 0 0 1 2.5 2.5V17M12 7l-7 7 7 7M12 7V7"/>',
      briefcase: '<path d="M19 21V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v16"/><path d="M3 10h18v-2a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2z"/><path d="M13 17v-6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6z"/>',
      rocket: '<path d="M4 5a2 2 0 0 1 2-2h.4a2 2 0 0 1 2 2v11.1a2 2 0 0 1-3.2 1.7L2 10.1z"/><path d="M18 13a2 2 0 0 1-2 2h-1v1h1a2 2 0 0 1 2-2v-1z"/><path d="M12 2L12 2"/>',
      target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
      graduation: '<path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M3 5v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5z"/><path d="M7 20l5-6 5 6"/>',
      'check-in': '<path d="M9 17l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/>',
    };
    const path = icons[name] || icons.star;
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function avatarHtml(name, size = 42, tone = 'primary') {
    const initials = StudyPass.Utils.escapeHtml(StudyPass.Utils.getInitials(name));
    return `<div class="avatar avatar-${tone}" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px">${initials}</div>`;
  }

  function statusBadge(status) {
    const safe = StudyPass.Utils.escapeHtml(status || 'pending');
    return `<span class="badge badge-${safe}">${safe}</span>`;
  }

  function emptyState(title, subtitle, icon = 'book') {
    return `
      <div class="empty-state">
        <div class="empty-illustration">${iconSvg(icon, 32)}</div>
        <h3>${StudyPass.Utils.escapeHtml(title)}</h3>
        <p>${StudyPass.Utils.escapeHtml(subtitle)}</p>
      </div>
    `;
  }

  function kpiRingSvg(percent, tone = 'primary') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    const r = 22;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - pct / 100);
    const toneClass = tone === 'success' ? 'is-success' : tone === 'amber' ? 'is-amber' : '';
    return `
      <div class="kpi-ring-wrap">
        <svg width="54" height="54" viewBox="0 0 54 54" class="kpi-ring-svg" aria-hidden="true">
          <circle cx="27" cy="27" r="${r}" class="kpi-ring-track" />
          <circle cx="27" cy="27" r="${r}" class="kpi-ring-fill ${toneClass}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
        </svg>
        <span class="kpi-ring-pct">${pct}%</span>
      </div>
    `;
  }

  function renderBentoKpi({ icon, tone = 'indigo', badge, badgeClass = 'badge-you', value, label, sub }) {
    return `
      <div class="bento-kpi">
        <div class="bento-kpi-top">
          <span class="bento-kpi-icon tone-${tone}">${iconSvg(icon, 18)}</span>
          <span class="badge ${badgeClass}">${StudyPass.Utils.escapeHtml(badge)}</span>
        </div>
        <div>
          <div class="bento-kpi-num">${StudyPass.Utils.escapeHtml(String(value))}</div>
          <div class="bento-kpi-label">${StudyPass.Utils.escapeHtml(label)}</div>
          ${sub ? `<div class="bento-kpi-sub">${StudyPass.Utils.escapeHtml(sub)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderBarChart(items) {
    if (!items || !items.length) return '';
    const maxVal = Math.max(1, ...items.map((i) => i.value));
    return `
      <div class="bar-chart" style="grid-template-columns:repeat(${items.length},1fr)">
        ${items
          .map((item) => {
            const hPct = item.value > 0 ? Math.max(10, Math.round((item.value / maxVal) * 100)) : 6;
            return `
            <div class="bar-col">
              <span class="bar-val">${StudyPass.Utils.escapeHtml(item.display || String(item.value))}</span>
              <div class="bar-track">
                <div class="bar-fill ${item.isToday ? 'is-today' : ''}" style="height:${hPct}%"></div>
              </div>
              <span class="bar-lbl">${StudyPass.Utils.escapeHtml(item.label)}</span>
            </div>
          `;
          })
          .join('')}
      </div>
    `;
  }

  function openConfirm({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
    const root = global.document.getElementById('modal-root');
    if (!root) return;
    const { escapeHtml } = StudyPass.Utils;
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h3 id="modal-title">${escapeHtml(title)}</h3>
          <p class="muted mt-xs">${escapeHtml(message)}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" id="modal-cancel">Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-ok">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;
    const close = () => {
      root.innerHTML = '';
    };
    root.querySelector('#modal-cancel').addEventListener('click', close);
    root.querySelector('#modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') close();
    });
    root.querySelector('#modal-ok').addEventListener('click', () => {
      close();
      if (onConfirm) onConfirm();
    });
  }

  function openLibraryInfoModal() {
    const root = global.document.getElementById('modal-root');
    if (!root) return;
    const { Store, Utils } = StudyPass;
    const lib = Store.getCurrentLibrary();
    const libraries = Store.getLibraries();
    const student = Store.getCurrentStudent();
    const freeSeats = Math.max(0, (lib.totalSeats || 40) - (lib.occupiedSeats || 0));

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-card modal-sheet stack" role="dialog" aria-modal="true" aria-labelledby="lib-modal-title">
          <div class="row-between">
            <div class="row gap-sm">
              <span class="quick-icon tone-indigo">${iconSvg('building', 18)}</span>
              <div>
                <span class="badge badge-approved">Connected Library</span>
                <h3 id="lib-modal-title" class="mt-xs">${Utils.escapeHtml(lib.name)}</h3>
              </div>
            </div>
            <button type="button" class="icon-btn-sm" id="lib-close-btn" aria-label="Close">✕</button>
          </div>

          <div class="lib-meta-grid">
            <div><span class="muted text-xs">Location</span><strong>${Utils.escapeHtml(lib.address)}</strong></div>
            <div><span class="muted text-xs">Timings</span><strong>${Utils.escapeHtml(lib.timings)}</strong></div>
            <div><span class="muted text-xs">Live Hall Status</span><strong>${Utils.escapeHtml(lib.crowdLevel)} · ${freeSeats}/${lib.totalSeats} seats free</strong></div>
            <div><span class="muted text-xs">Help Desk</span><strong>${Utils.escapeHtml(lib.deskPhone)}</strong></div>
          </div>

          <div>
            <span class="muted text-xs">Included Facilities</span>
            <div class="subject-pills mt-xs">
              ${(lib.amenities || []).map((a) => `<span class="badge badge-you">${Utils.escapeHtml(a)}</span>`).join('')}
            </div>
          </div>

          <div class="card" style="padding:10px 12px">
            <span class="muted text-xs">Library House Rules</span>
            <p class="text-xs mt-xs">${Utils.escapeHtml(lib.rules)}</p>
          </div>

          ${
            student
              ? `
              <div class="field">
                <label for="lib-switch-select">Preview Another Connected Library (Multi-Tenant Demo)</label>
                <select id="lib-switch-select" class="input">
                  ${libraries
                    .map(
                      (l) =>
                        `<option value="${l.id}" ${l.id === lib.id ? 'selected' : ''}>${Utils.escapeHtml(l.name)} (${Utils.escapeHtml(l.city)})</option>`
                    )
                    .join('')}
                </select>
              </div>
            `
              : ''
          }
        </div>
      </div>
    `;

    const close = () => {
      root.innerHTML = '';
    };
    root.querySelector('#lib-close-btn').addEventListener('click', close);
    root.querySelector('#modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') close();
    });

    const sel = root.querySelector('#lib-switch-select');
    if (sel && student) {
      sel.addEventListener('change', (e) => {
        const nextLib = Store.switchStudentLibrary(student.id, e.target.value);
        close();
        Utils.showToast(`Switched library to ${nextLib.shortName} ✓`);
        StudyPass.App.refreshChrome();
        StudyPass.Router.render();
      });
    }
  }

  function celebrateUnlock(badge) {
    if (!badge) return;
    const root = global.document.getElementById('modal-root');
    if (!root) return;
    const { escapeHtml } = StudyPass.Utils;
    const confettiDots = Array.from({ length: 14 }, (_, i) => {
      const left = 8 + i * 6.5;
      const delay = (i % 5) * 80;
      return `<span class="confetti-dot confetti-${i % 4}" style="left:${left}%;animation-delay:${delay}ms"></span>`;
    }).join('');

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-card celebrate-card" role="dialog" aria-modal="true">
          <div class="confetti-stage" aria-hidden="true">${confettiDots}</div>
          <div class="badge-unlock-orb">${iconSvg(badge.icon, 32)}</div>
          <span class="pill pill-amber mt-sm">Achievement Unlocked!</span>
          <h2 class="mt-xs">${escapeHtml(badge.label)}</h2>
          <p class="muted text-sm mt-xs">${escapeHtml(badge.desc)}</p>
          <button type="button" class="btn btn-primary btn-full mt-sm" id="celebrate-ok">Awesome!</button>
        </div>
      </div>
    `;
    const close = () => {
      root.innerHTML = '';
    };
    root.querySelector('#celebrate-ok').addEventListener('click', close);
    root.querySelector('#modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') close();
    });
  }

  StudyPass.Components = {
    iconSvg,
    avatarHtml,
    statusBadge,
    emptyState,
    kpiRingSvg,
    renderBentoKpi,
    renderBarChart,
    openConfirm,
    openLibraryInfoModal,
    celebrateUnlock,
  };
})(window);
