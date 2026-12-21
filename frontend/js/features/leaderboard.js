(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let uiState = {
    scope: 'my_library', // 'my_library' | 'all_libraries'
    view: 'students',    // 'students' | 'my_section' | 'quiz_xp'
    timeframe: 'week',   // 'week' | 'month' | 'all'
    libraryFilter: 'ALL',
  };

  function renderLeaderboard(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const current = Store.getCurrentStudent();
    const currentLib = Store.getCurrentLibrary();
    const libraries = Store.getLibraries();
    const approved = Store.getStudents().filter((s) => s.status === 'approved');
    const attendance = Store.getAttendance();
    const sessions = Store.getSessions();

    const getLibShort = (libId) => {
      const found = libraries.find((l) => l.id === libId);
      return found ? found.shortName : 'Library';
    };

    const allEnriched = approved.map((s) => ({
      student: s,
      libName: getLibShort(s.libraryId),
      metrics: Utils.computeStudentRankMetrics(s, attendance, sessions, uiState.timeframe),
    }));

    const myLibId = current ? current.libraryId : currentLib.id;
    const myLibName = getLibShort(myLibId);
    const mySection = current ? current.section : CONFIG.SECTIONS[0];

    const scopedEnriched =
      uiState.scope === 'my_library'
        ? allEnriched.filter((e) => e.student.libraryId === myLibId)
        : uiState.libraryFilter !== 'ALL'
        ? allEnriched.filter((e) => e.student.libraryId === uiState.libraryFilter)
        : allEnriched;

    // Current student's position in My Library and across All Libraries
    const sortedMyLib = allEnriched
      .filter((e) => e.student.libraryId === myLibId)
      .sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
    const sortedAllLibs = [...allEnriched].sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);

    const myLibRankIdx = current ? sortedMyLib.findIndex((e) => e.student.id === current.id) : -1;
    const allLibsRankIdx = current ? sortedAllLibs.findIndex((e) => e.student.id === current.id) : -1;

    let listToDisplay = [];
    let metricMode = 'minutes';
    let subtitle = '';

    if (uiState.view === 'my_section') {
      listToDisplay = scopedEnriched
        .filter((e) => e.student.section === mySection)
        .sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
      subtitle =
        uiState.scope === 'my_library'
          ? `${mySection} students in ${myLibName}`
          : `${mySection} students across ${uiState.libraryFilter === 'ALL' ? 'all libraries' : getLibShort(uiState.libraryFilter)}`;
    } else if (uiState.view === 'quiz_xp') {
      metricMode = 'xp';
      listToDisplay = [...scopedEnriched]
        .sort((a, b) => (b.student.quizXP || 0) - (a.student.quizXP || 0));
      subtitle =
        uiState.scope === 'my_library'
          ? `Student Quiz XP in ${myLibName}`
          : `Student Quiz XP across ${uiState.libraryFilter === 'ALL' ? 'all libraries' : getLibShort(uiState.libraryFilter)}`;
    } else {
      listToDisplay = [...scopedEnriched].sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
      subtitle =
        uiState.scope === 'my_library'
          ? `Students in ${myLibName} · +${CONFIG.ATTENDANCE_BONUS_MINUTES}m per visit`
          : `All students across ${uiState.libraryFilter === 'ALL' ? `all ${libraries.length} libraries` : getLibShort(uiState.libraryFilter)}`;
    }

    const maxScore = listToDisplay.length
      ? Math.max(
          1,
          ...listToDisplay.map((e) => (metricMode === 'xp' ? e.student.quizXP || 0 : e.metrics.scoreMinutes))
        )
      : 1;

    const top3 = listToDisplay.slice(0, 3);
    const rest = listToDisplay.slice(3);

    const podiumOrder = [
      { entry: top3[1], place: 2, medal: 'silver', height: 78 },
      { entry: top3[0], place: 1, medal: 'gold', height: 106 },
      { entry: top3[2], place: 3, medal: 'bronze', height: 62 },
    ];

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Student Leaderboard</h1>
            <p class="muted text-sm">${Utils.escapeHtml(subtitle)}</p>
          </div>
        </div>

        <!-- Your Rank KPI Pair -->
        ${
          current
            ? `<div class="rank-kpi-pair">
                <div class="rank-kpi-box">
                  <span class="muted text-xs">${Utils.escapeHtml(myLibName)} Rank</span>
                  <strong style="color:var(--success)">${myLibRankIdx >= 0 ? `#${myLibRankIdx + 1}` : 'Pending'}</strong>
                </div>
                <div class="rank-kpi-box">
                  <span class="muted text-xs">All Libraries Rank</span>
                  <strong style="color:var(--primary)">${allLibsRankIdx >= 0 ? `#${allLibsRankIdx + 1}` : 'Unranked'}</strong>
                </div>
              </div>`
            : ''
        }

        <!-- Primary Scope: My Library vs All Libraries -->
        <div class="segmented" role="tablist" aria-label="Leaderboard scope">
          <button type="button" class="seg-btn ${uiState.scope === 'my_library' ? 'active' : ''}" data-lb-scope="my_library">
            My Library (${Utils.escapeHtml(myLibName)})
          </button>
          <button type="button" class="seg-btn ${uiState.scope === 'all_libraries' ? 'active' : ''}" data-lb-scope="all_libraries">
            All Libraries (${allEnriched.length})
          </button>
        </div>

        <!-- Optional Library Filter Pills when viewing All Libraries -->
        ${
          uiState.scope === 'all_libraries'
            ? `<div class="pill-tabs" aria-label="Filter by library">
                <button type="button" class="pill-tab ${uiState.libraryFilter === 'ALL' ? 'active' : ''}" data-lb-lib="ALL">All Libraries</button>
                ${libraries
                  .map(
                    (lib) => `
                  <button type="button" class="pill-tab ${uiState.libraryFilter === lib.id ? 'active' : ''}" data-lb-lib="${Utils.escapeHtml(lib.id)}">
                    ${Utils.escapeHtml(lib.shortName)}
                  </button>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }

        <!-- Student Ranking Metric Tabs -->
        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${uiState.view === 'students' ? 'active' : ''}" data-lb-view="students">Study Hours</button>
          <button type="button" class="pill-tab ${uiState.view === 'my_section' ? 'active' : ''}" data-lb-view="my_section">My Section (${Utils.escapeHtml(mySection)})</button>
          <button type="button" class="pill-tab ${uiState.view === 'quiz_xp' ? 'active' : ''}" data-lb-view="quiz_xp">Quiz XP</button>
        </div>

        ${
          uiState.view !== 'quiz_xp'
            ? `
            <div class="segmented">
              <button type="button" class="seg-btn ${uiState.timeframe === 'week' ? 'active' : ''}" data-lb-time="week">This Week</button>
              <button type="button" class="seg-btn ${uiState.timeframe === 'month' ? 'active' : ''}" data-lb-time="month">This Month</button>
              <button type="button" class="seg-btn ${uiState.timeframe === 'all' ? 'active' : ''}" data-lb-time="all">All Time</button>
            </div>
          `
            : ''
        }

        ${
          listToDisplay.length === 0
            ? Components.emptyState('No Ranked Students Yet', 'No approved students match this filter yet.', 'trophy')
            : `
            <div class="podium">
              ${podiumOrder
                .map(({ entry, place, medal, height }) => {
                  if (!entry) return '<div class="podium-col"></div>';
                  const valLabel =
                    metricMode === 'xp'
                      ? `${entry.student.quizXP || 0} XP`
                      : Utils.formatDuration(entry.metrics.scoreMinutes);
                  const isMe = current && entry.student.id === current.id;
                  return `
                  <div class="podium-col">
                    ${place === 1 ? '<span class="crown-icon">👑</span>' : ''}
                    ${Components.avatarHtml(entry.student.name, place === 1 ? 56 : 46, medal === 'gold' ? 'gold' : 'primary')}
                    <strong class="podium-name truncate">${Utils.escapeHtml(entry.student.name.split(' ')[0])}${isMe ? ' (You)' : ''}</strong>
                    <span class="muted text-xs">${valLabel}</span>
                    ${uiState.scope === 'all_libraries' ? `<span class="muted" style="font-size:10px">${Utils.escapeHtml(entry.libName)}</span>` : ''}
                    <div class="podium-bar podium-${medal}" style="height:${height}px">${place}</div>
                  </div>
                `;
                })
                .join('')}
            </div>

            <div class="stack" style="gap:8px">
              ${rest
                .map((entry, idx) => {
                  const rank = idx + 4;
                  const s = entry.student;
                  const isMe = current && s.id === current.id;
                  const rawScore = metricMode === 'xp' ? s.quizXP || 0 : entry.metrics.scoreMinutes;
                  const pct = Math.max(6, Math.round((rawScore / maxScore) * 100));
                  const displayVal = metricMode === 'xp' ? `${rawScore} XP` : Utils.formatDuration(rawScore);
                  const kudos = s.kudos || { fire: 0, clap: 0 };

                  return `
                  <div class="card rank-row ${isMe ? 'rank-row-me' : ''}">
                    <span class="rank-num">${rank}</span>
                    ${Components.avatarHtml(s.name, 40, isMe ? 'gold' : 'primary')}
                    <div class="flex-1 min-w-0">
                      <div class="row gap-xs">
                        <strong class="truncate">${Utils.escapeHtml(s.name)}</strong>
                        ${isMe ? '<span class="badge badge-you">You</span>' : ''}
                      </div>
                      <p class="muted text-xs truncate">
                        ${Utils.escapeHtml(s.section)}${uiState.scope === 'all_libraries' ? ` · ${Utils.escapeHtml(entry.libName)}` : ''} · 🔥 ${s.streak}d
                      </p>
                      <div class="progress-track mt-xs" style="height:5px"><div class="progress-fill" style="width:${pct}%"></div></div>
                    </div>
                    <div style="text-align:right">
                      <strong class="rank-val">${displayVal}</strong>
                      <div class="row gap-xs mt-xs" style="justify-content:flex-end">
                        <button type="button" class="kudos-btn" data-kudos="${s.id}" data-kudos-type="fire" aria-label="Send fire kudos to ${Utils.escapeHtml(s.name)}">🔥 ${kudos.fire}</button>
                        <button type="button" class="kudos-btn" data-kudos="${s.id}" data-kudos-type="clap" aria-label="Send clap kudos to ${Utils.escapeHtml(s.name)}">👏 ${kudos.clap}</button>
                      </div>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          `
        }
      </div>
    `;

    container.querySelectorAll('[data-lb-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.scope = btn.dataset.lbScope;
        if (uiState.scope === 'my_library') {
          uiState.libraryFilter = 'ALL';
        }
        renderLeaderboard(container);
      });
    });

    container.querySelectorAll('[data-lb-lib]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.libraryFilter = btn.dataset.lbLib;
        renderLeaderboard(container);
      });
    });

    container.querySelectorAll('[data-lb-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.view = btn.dataset.lbView;
        renderLeaderboard(container);
      });
    });

    container.querySelectorAll('[data-lb-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.timeframe = btn.dataset.lbTime;
        renderLeaderboard(container);
      });
    });

    container.querySelectorAll('[data-kudos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const updated = Store.giveKudos(btn.dataset.kudos, btn.dataset.kudosType);
        if (updated) {
          Utils.showToast(`Sent ${btn.dataset.kudosType === 'clap' ? '👏' : '🔥'} kudos to ${updated.name.split(' ')[0]}!`);
        }
        renderLeaderboard(container);
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderLeaderboard = renderLeaderboard;
})(window);
