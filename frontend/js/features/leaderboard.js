(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let uiState = {
    scope: 'my_library', // 'my_library' | 'all_libraries' | 'friends'
    view: 'students',    // 'students' | 'my_section' | 'quiz_xp' | 'consistency' | 'sections_overview'
    timeframe: 'week',   // 'week' | 'month' | 'all'
    libraryFilter: 'ALL',
  };

  function computeConsistencyScore(student, visits, goalsCount) {
    const streakPts = (student.streak || 0) * 12;
    const visitPts = Math.min(30, visits) * 8;
    const goalPts = Math.min(10, goalsCount) * 10;
    const focusPts = Math.min(300, Math.round((student.totalMinutes || 0) / 15));
    return streakPts + visitPts + goalPts + focusPts;
  }

  function renderDeltaBadge(delta) {
    if (delta > 0) {
      return `<span class="text-xs" style="color:var(--success);font-weight:700" title="Up ${delta} ranks">▲ +${delta}</span>`;
    }
    if (delta < 0) {
      return `<span class="text-xs" style="color:var(--danger);font-weight:700" title="Down ${Math.abs(delta)} ranks">▼ ${delta}</span>`;
    }
    return '<span class="muted text-xs" title="Rank unchanged">•</span>';
  }

  function renderLeaderboard(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const current = Store.getCurrentStudent();
    const currentLib = Store.getCurrentLibrary();
    const libraries = Store.getLibraries();
    const approved = Store.getStudents().filter((s) => s.status === 'approved');
    const attendance = Store.getAttendance();
    const sessions = Store.getSessions();
    const friendsList = current ? Store.getFriends(current.id) : [];

    const getLibShort = (libId) => {
      const found = libraries.find((l) => l.id === libId);
      return found ? found.shortName : 'Library';
    };

    const allEnriched = approved.map((s) => {
      const metrics = Utils.computeStudentRankMetrics(s, attendance, sessions, uiState.timeframe);
      const visits = attendance.filter((a) => a.studentId === s.id && a.verified).length;
      const doneGoals = Store.getGoals(s.id).filter((g) => g.done).length;
      const earnedBadges = CONFIG.BADGES.filter((b) => b.check(s, visits));
      const consistencyScore = computeConsistencyScore(s, visits, doneGoals);
      return {
        student: s,
        libName: getLibShort(s.libraryId),
        metrics,
        visits,
        earnedBadges,
        consistencyScore,
      };
    });

    const myLibId = current ? current.libraryId : currentLib.id;
    const myLibName = getLibShort(myLibId);
    const mySection = current ? current.section : CONFIG.SECTIONS[0];

    let scopedEnriched = allEnriched;
    if (uiState.scope === 'my_library') {
      scopedEnriched = allEnriched.filter((e) => e.student.libraryId === myLibId);
    } else if (uiState.scope === 'friends') {
      scopedEnriched = allEnriched.filter(
        (e) => (current && e.student.id === current.id) || friendsList.includes(e.student.id)
      );
    } else if (uiState.libraryFilter !== 'ALL') {
      scopedEnriched = allEnriched.filter((e) => e.student.libraryId === uiState.libraryFilter);
    }

    // Personal Rank Tracking across metrics
    const sortedMyLib = allEnriched
      .filter((e) => e.student.libraryId === myLibId)
      .sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
    const sortedAllLibs = [...allEnriched].sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
    const sortedXp = [...allEnriched].sort((a, b) => (b.student.quizXP || 0) - (a.student.quizXP || 0));
    const sortedCons = [...allEnriched].sort((a, b) => b.consistencyScore - a.consistencyScore);

    const myLibRankIdx = current ? sortedMyLib.findIndex((e) => e.student.id === current.id) : -1;
    const allLibsRankIdx = current ? sortedAllLibs.findIndex((e) => e.student.id === current.id) : -1;
    const myXpRankIdx = current ? sortedXp.findIndex((e) => e.student.id === current.id) : -1;
    const myConsRankIdx = current ? sortedCons.findIndex((e) => e.student.id === current.id) : -1;

    // Library-wise aggregate leaderboard summary
    const libraryStandings = libraries
      .map((lib) => {
        const members = allEnriched.filter((e) => e.student.libraryId === lib.id);
        const totalMins = members.reduce((sum, m) => sum + m.metrics.scoreMinutes, 0);
        const avgMins = members.length ? Math.round(totalMins / members.length) : 0;
        const avgStreak = members.length
          ? Math.round(members.reduce((sum, m) => sum + (m.student.streak || 0), 0) / members.length)
          : 0;
        return { lib, count: members.length, totalMins, avgMins, avgStreak };
      })
      .sort((a, b) => b.avgMins - a.avgMins);

    // Section-wise summary within scope
    const sectionStandings = CONFIG.SECTIONS.map((sec) => {
      const members = scopedEnriched.filter((e) => e.student.section === sec);
      const totalMins = members.reduce((sum, m) => sum + m.metrics.scoreMinutes, 0);
      const avgMins = members.length ? Math.round(totalMins / members.length) : 0;
      return { section: sec, count: members.length, totalMins, avgMins };
    }).sort((a, b) => b.avgMins - a.avgMins);

    let listToDisplay = [];
    let metricMode = 'minutes';
    let subtitle = '';

    if (uiState.view === 'my_section') {
      listToDisplay = scopedEnriched
        .filter((e) => e.student.section === mySection)
        .sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
      subtitle = `${mySection} peer ranking · Focus + ${CONFIG.ATTENDANCE_BONUS_MINUTES}m verified visit bonus`;
    } else if (uiState.view === 'quiz_xp') {
      metricMode = 'xp';
      listToDisplay = [...scopedEnriched].sort((a, b) => (b.student.quizXP || 0) - (a.student.quizXP || 0));
      subtitle = 'Verified XP from Quizzes, Mocks, Focus & Daily Check-ins (Anti-spam guarded)';
    } else if (uiState.view === 'consistency') {
      metricMode = 'consistency';
      listToDisplay = [...scopedEnriched].sort((a, b) => b.consistencyScore - a.consistencyScore);
      subtitle = 'Ranked by Daily Streaks + Library Attendance Visits + Completed Goals';
    } else {
      listToDisplay = [...scopedEnriched].sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes);
      subtitle =
        uiState.scope === 'friends'
          ? `Your study circle (${scopedEnriched.length} members)`
          : uiState.scope === 'my_library'
            ? `Students in ${myLibName} · +${CONFIG.ATTENDANCE_BONUS_MINUTES}m per verified visit`
            : `All students across ${uiState.libraryFilter === 'ALL' ? `${libraries.length} libraries` : getLibShort(uiState.libraryFilter)}`;
    }

    const deltas = Store.getRankDeltas(
      `seed_${uiState.scope}_${uiState.view}`,
      listToDisplay.map((e) => e.student.id)
    );

    const getEntryMetricVal = (entry) => {
      if (metricMode === 'xp') return entry.student.quizXP || 0;
      if (metricMode === 'consistency') return entry.consistencyScore;
      return entry.metrics.scoreMinutes;
    };

    const formatEntryMetric = (entry) => {
      if (metricMode === 'xp') return `${entry.student.quizXP || 0} XP`;
      if (metricMode === 'consistency') return `${entry.consistencyScore} pts`;
      return Utils.formatDuration(entry.metrics.scoreMinutes);
    };

    const maxScore = listToDisplay.length ? Math.max(1, ...listToDisplay.map(getEntryMetricVal)) : 1;
    const top3 = listToDisplay.slice(0, 3);
    const rest = listToDisplay.slice(3);

    const podiumOrder = [
      { entry: top3[1], place: 2, medal: 'silver', height: 78 },
      { entry: top3[0], place: 1, medal: 'gold', height: 106 },
      { entry: top3[2], place: 3, medal: 'bronze', height: 62 },
    ];

    container.innerHTML = `
      <div class="stack">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h1 class="page-title">Leaderboard &amp; Standings</h1>
            <p class="muted text-sm">${Utils.escapeHtml(subtitle)}</p>
          </div>
          <span class="badge badge-you">Balanced Fair Scoring ✓</span>
        </div>

        ${
          current
            ? `<div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))">
                <div class="card kpi-card">
                  <span class="muted text-xs">${Utils.escapeHtml(myLibName)} Rank</span>
                  <div class="row-between mt-xs">
                    <strong style="font-size:1.25rem;color:var(--success)">${myLibRankIdx >= 0 ? `#${myLibRankIdx + 1}` : 'Pending'}</strong>
                    ${renderDeltaBadge(deltas[current.id] || 0)}
                  </div>
                </div>
                <div class="card kpi-card">
                  <span class="muted text-xs">Global Rank</span>
                  <strong class="mt-xs" style="display:block;font-size:1.25rem;color:var(--primary)">${allLibsRankIdx >= 0 ? `#${allLibsRankIdx + 1}` : '—'}</strong>
                </div>
                <div class="card kpi-card">
                  <span class="muted text-xs">Consistency Rank</span>
                  <strong class="mt-xs" style="display:block;font-size:1.25rem;color:var(--amber)">${myConsRankIdx >= 0 ? `#${myConsRankIdx + 1}` : '—'}</strong>
                </div>
                <div class="card kpi-card">
                  <span class="muted text-xs">XP Rank</span>
                  <strong class="mt-xs" style="display:block;font-size:1.25rem">${myXpRankIdx >= 0 ? `#${myXpRankIdx + 1}` : '—'}</strong>
                </div>
              </div>`
            : ''
        }

        <div class="segmented" style="grid-template-columns:repeat(3,1fr)" role="tablist" aria-label="Leaderboard scope">
          <button type="button" class="seg-btn ${uiState.scope === 'my_library' ? 'active' : ''}" data-lb-scope="my_library">
            My Library
          </button>
          <button type="button" class="seg-btn ${uiState.scope === 'all_libraries' ? 'active' : ''}" data-lb-scope="all_libraries">
            All Libraries (${allEnriched.length})
          </button>
          <button type="button" class="seg-btn ${uiState.scope === 'friends' ? 'active' : ''}" data-lb-scope="friends">
            Friends (${friendsList.length})
          </button>
        </div>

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

        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${uiState.view === 'students' ? 'active' : ''}" data-lb-view="students">Study Hours</button>
          <button type="button" class="pill-tab ${uiState.view === 'consistency' ? 'active' : ''}" data-lb-view="consistency">Consistency</button>
          <button type="button" class="pill-tab ${uiState.view === 'my_section' ? 'active' : ''}" data-lb-view="my_section">My Section (${Utils.escapeHtml(mySection)})</button>
          <button type="button" class="pill-tab ${uiState.view === 'quiz_xp' ? 'active' : ''}" data-lb-view="quiz_xp">XP Ranks</button>
          <button type="button" class="pill-tab ${uiState.view === 'sections_overview' ? 'active' : ''}" data-lb-view="sections_overview">Libraries &amp; Sections</button>
        </div>

        ${
          uiState.view !== 'quiz_xp' && uiState.view !== 'sections_overview'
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
          uiState.view === 'sections_overview'
            ? `
          <div class="desk-grid-2">
            <div class="card stack">
              <h3 class="card-title">Library-Wise Rankings (Avg Study/Student)</h3>
              ${libraryStandings
                .map(
                  (item, i) => `
                <div class="history-row">
                  <div>
                    <strong>#${i + 1} ${Utils.escapeHtml(item.lib.name)}</strong>
                    <p class="muted text-xs">${item.count} active members · Avg streak ${item.avgStreak}d</p>
                  </div>
                  <div style="text-align:right">
                    <strong style="color:var(--primary)">${Utils.formatDuration(item.avgMins)}/student</strong>
                    <p class="muted text-xs">${Utils.formatDuration(item.totalMins)} total</p>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>

            <div class="card stack">
              <h3 class="card-title">Section-Wise Standings</h3>
              ${sectionStandings
                .map(
                  (sec, i) => `
                <div class="history-row">
                  <div>
                    <strong>#${i + 1} ${Utils.escapeHtml(sec.section)}</strong>
                    <p class="muted text-xs">${sec.count} scholars in current scope</p>
                  </div>
                  <div style="text-align:right">
                    <strong style="color:var(--success)">${Utils.formatDuration(sec.avgMins)}/student</strong>
                    <p class="muted text-xs">${Utils.formatDuration(sec.totalMins)} total</p>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : listToDisplay.length === 0
              ? Components.emptyState('No Ranked Students Yet', 'Add study friends or adjust filters to view peer standings.', 'trophy')
              : `
            <div class="podium">
              ${podiumOrder
                .map(({ entry, place, medal, height }) => {
                  if (!entry) return '<div class="podium-col"></div>';
                  const isMe = current && entry.student.id === current.id;
                  const delta = deltas[entry.student.id] || 0;
                  return `
                  <div class="podium-col">
                    ${place === 1 ? '<span class="crown-icon">👑</span>' : ''}
                    ${Components.avatarHtml(entry.student.name, place === 1 ? 56 : 46, medal === 'gold' ? 'gold' : 'primary')}
                    <strong class="podium-name truncate">${Utils.escapeHtml(entry.student.name.split(' ')[0])}${isMe ? ' (You)' : ''}</strong>
                    <span class="muted text-xs">${formatEntryMetric(entry)} ${renderDeltaBadge(delta)}</span>
                    <span class="muted" style="font-size:10px">🏅 ${entry.earnedBadges.length} badges${uiState.scope !== 'my_library' ? ` · ${Utils.escapeHtml(entry.libName)}` : ''}</span>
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
                  const isFriend = current && friendsList.includes(s.id);
                  const rawScore = getEntryMetricVal(entry);
                  const pct = Math.max(6, Math.round((rawScore / maxScore) * 100));
                  const displayVal = formatEntryMetric(entry);
                  const kudos = s.kudos || { fire: 0, clap: 0 };
                  const delta = deltas[s.id] || 0;

                  return `
                  <div class="card rank-row ${isMe ? 'rank-row-me' : ''}">
                    <div style="text-align:center;min-width:28px">
                      <span class="rank-num" style="display:block">${rank}</span>
                      ${renderDeltaBadge(delta)}
                    </div>
                    ${Components.avatarHtml(s.name, 40, isMe ? 'gold' : 'primary')}
                    <div class="flex-1 min-w-0">
                      <div class="row gap-xs" style="flex-wrap:wrap">
                        <strong class="truncate">${Utils.escapeHtml(s.name)}</strong>
                        ${isMe ? '<span class="badge badge-you">You</span>' : ''}
                        ${isFriend ? '<span class="pill pill-green" style="font-size:10px;padding:2px 6px">Friend</span>' : ''}
                        <span class="muted text-xs">🏅 ${entry.earnedBadges.length}</span>
                      </div>
                      <p class="muted text-xs truncate">
                        ${Utils.escapeHtml(s.section)}${uiState.scope !== 'my_library' ? ` · ${Utils.escapeHtml(entry.libName)}` : ''} · 🔥 ${s.streak}d streak
                      </p>
                      <div class="progress-track mt-xs" style="height:5px"><div class="progress-fill" style="width:${pct}%"></div></div>
                    </div>
                    <div style="text-align:right">
                      <strong class="rank-val">${displayVal}</strong>
                      <div class="row gap-xs mt-xs" style="justify-content:flex-end;flex-wrap:wrap">
                        ${
                          !isMe && current
                            ? `<button type="button" class="kudos-btn" data-toggle-friend="${s.id}">${isFriend ? '✓ Friend' : '+ Friend'}</button>`
                            : ''
                        }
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
        if (uiState.scope !== 'all_libraries') {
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

    container.querySelectorAll('[data-toggle-friend]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!current) return;
        const added = Store.toggleFriend(current.id, btn.dataset.toggleFriend);
        Utils.showToast(added ? 'Added to study friends ✓' : 'Removed from friends');
        renderLeaderboard(container);
      });
    });

    container.querySelectorAll('[data-kudos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = Store.giveKudos(btn.dataset.kudos, btn.dataset.kudosType);
        if (res && res.ok && res.student) {
          Utils.showToast(`Sent ${btn.dataset.kudosType === 'clap' ? '👏' : '🔥'} kudos to ${res.student.name.split(' ')[0]}!`);
          renderLeaderboard(container);
        } else if (res && res.reason) {
          Utils.showToast(res.reason);
        }
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderLeaderboard = renderLeaderboard;
})(window);
