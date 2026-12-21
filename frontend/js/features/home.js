(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function renderHome(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const student = Store.getCurrentStudent();
    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in or register to start tracking.', 'user');
      return;
    }

    const lib = Store.getCurrentLibrary();
    const sessions = Store.getSessions();
    const attendance = Store.getAttendance();
    const announcements = Store.getAnnouncements();
    const students = Store.getStudents().filter((s) => s.status === 'approved');
    const careerGoals = Store.getCareerGoals(student.id);
    const researchPapers = Store.getResearchPapers(student.id);
    const internships = Store.getInternships(student.id);
    const streakFreeze = Store.getStreakFreezes(student.id);
    const alreadyCheckedIn = Store.hasCheckedInToday(student.id);

    const todayMins = Utils.getTodayStudyMinutes(student.id, sessions);
    const weekMins = Utils.getWeeklyStudyMinutes(student.id, sessions);
    const targetMins = CONFIG.DEFAULT_DAILY_TARGET_MINUTES;
    const pct = Math.min(100, Math.round((todayMins / targetMins) * 100));
    const weekPct = Math.min(100, Math.round((weekMins / CONFIG.DEFAULT_WEEKLY_TARGET_MINUTES) * 100));
    const openVisit = Store.getOpenAttendance(student.id);
    const unread = Utils.getUnreadAnnouncements(announcements, student);
    const urgentUnread = unread.find((a) => a.priority === 'urgent');
    const goals = Store.getGoals(student.id);
    const doneGoals = goals.filter((g) => g.done).length;
    const examDays = Utils.daysLeft(student.examDate);
    const freeSeats = Math.max(0, (lib.totalSeats || 40) - (lib.occupiedSeats || 0));
    const occPct = Math.min(100, Math.round(((lib.occupiedSeats || 0) / Math.max(1, lib.totalSeats || 40)) * 100));
    const weekChart = Utils.getLast7DaysStudy(student.id, sessions);
    const weekPeak = Math.max(0, ...weekChart.map((d) => d.value));
    const weekAvg = Math.round(weekChart.reduce((s, d) => s + d.value, 0) / 7);

    const myLibStudents = students.filter((s) => s.libraryId === lib.id);
    const myLibRanked = myLibStudents
      .map((s) => ({
        id: s.id,
        score: Utils.computeStudentRankMetrics(s, attendance, sessions, 'week').scoreMinutes,
      }))
      .sort((a, b) => b.score - a.score);
    const myRankNum = myLibRanked.findIndex((r) => r.id === student.id) + 1;

    const studyingNow = students
      .filter((s) => s.id !== student.id)
      .slice(0, 4)
      .map((s, idx) => ({
        student: s,
        activity: ['Core CS · 42m', 'Quant MCQs · 28m', 'DSA Sprint · 19m', 'Mock Review · 55m'][idx % 4],
      }));

    const warriorPool = myLibStudents.length >= 3 ? myLibStudents : students;
    const topWarriors = warriorPool
      .map((s) => ({
        student: s,
        metrics: Utils.computeStudentRankMetrics(s, attendance, sessions, 'week'),
      }))
      .sort((a, b) => b.metrics.scoreMinutes - a.metrics.scoreMinutes)
      .slice(0, 5);

    container.innerHTML = `
      <div class="stack">
        ${
          urgentUnread
            ? `
            <button type="button" class="urgent-banner" data-nav="#updates">
              <span class="urgent-dot"></span>
              <div class="urgent-text">
                <strong>${urgentUnread.category === 'news' ? 'EXAM NEWS' : 'LIBRARY ALERT'}: ${Utils.escapeHtml(urgentUnread.title)}</strong>
                <span>${Utils.escapeHtml(urgentUnread.message)}</span>
              </div>
              ${Components.iconSvg('chevron', 18)}
            </button>
          `
            : ''
        }

        <!-- Connected Library Info Strip -->
        <button type="button" class="lib-banner-card" id="home-lib-info-btn">
          <span class="quick-icon tone-indigo">${Components.iconSvg('building', 18)}</span>
          <div class="flex-1 min-w-0 text-left">
            <div class="row gap-xs">
              <strong class="truncate">${Utils.escapeHtml(lib.name)}</strong>
            </div>
            <p class="muted text-xs truncate">${Utils.escapeHtml(lib.city)} · ${Utils.escapeHtml(lib.crowdLevel)} (${freeSeats} seats free)</p>
          </div>
          <span class="badge badge-approved">Info ›</span>
        </button>

        <!-- Greeting Header -->
        <div class="hero-greeting">
          <div>
            <p class="muted text-sm">${Utils.getGreeting()},</p>
            <h1 class="page-title">${Utils.escapeHtml(student.name.split(' ')[0])} 👋</h1>
          </div>
          <div class="row gap-xs">
            <span class="pill pill-amber">${Components.iconSvg('flame', 15)} ${student.streak}d</span>
            ${Components.statusBadge(student.status)}
          </div>
        </div>

        <!-- Dream Card with Live Exam Countdown -->
        <div class="dream-card">
          <div class="dream-copy">
            <span class="dream-kicker">STUDY PASSPORT · ${Utils.escapeHtml(student.section)}</span>
            <h2>${Utils.escapeHtml(student.goal || 'Focused Daily Study')}</h2>
            <p>${Utils.escapeHtml(student.name)} · Seat ${Utils.escapeHtml(student.seat || 'A-12')}</p>
            ${examDays !== null ? `<span class="exam-countdown-chip">⏳ ${examDays} DAYS TO EXAM</span>` : ''}
            <div class="dream-meta">
              <span>${Utils.formatDuration(student.totalMinutes)} lifetime</span>
              <span>•</span>
              <span>${student.quizXP || 0} Quiz XP</span>
            </div>
          </div>
          <button type="button" class="dream-shield" id="home-edit-exam-btn" aria-label="Edit target exam" title="Edit goal &amp; exam date">
            ${Components.iconSvg('shield', 28)}
          </button>
        </div>

        <!-- 3-Column Hero KPI Strip -->
        <div class="kpi-strip-3">
          <div class="kpi-pill-card tone-amber">
            <span class="kpi-pill-label">🔥 Streak</span>
            <strong class="kpi-pill-val">${student.streak}d</strong>
            <span class="kpi-pill-sub">Best: ${student.bestStreak || student.streak}d</span>
          </div>
          <div class="kpi-pill-card">
            <span class="kpi-pill-label">⏱ This Week</span>
            <strong class="kpi-pill-val">${Utils.formatDuration(weekMins)}</strong>
            <span class="kpi-pill-sub">${weekPct}% of 28h goal</span>
          </div>
          <button type="button" class="kpi-pill-card tone-green" data-nav="#leaderboard">
            <span class="kpi-pill-label">🏆 Rank</span>
            <strong class="kpi-pill-val">${myRankNum > 0 ? `#${myRankNum}` : '—'}</strong>
            <span class="kpi-pill-sub">${Utils.escapeHtml(lib.shortName)}</span>
          </button>
        </div>

        <form id="home-exam-form" class="card stack hidden">
          <h3 class="card-title">Exam Countdown Target</h3>
          <div class="grid-2">
            <input type="text" id="exam-goal-input" class="input" value="${Utils.escapeHtml(student.goal || '')}" placeholder="Target exam" />
            <input type="date" id="exam-date-input" class="input" value="${Utils.escapeHtml(student.examDate || '')}" />
          </div>
          <div class="row gap-xs">
            <button type="submit" class="btn btn-primary btn-sm">Save Target</button>
            <button type="button" class="btn btn-ghost btn-sm" id="cancel-exam-btn">Cancel</button>
          </div>
        </form>

        <!-- Dual Hero KPI Cards -->
        <div class="grid-2">
          <div class="card hero-kpi-card">
            <div class="hero-kpi-head">
              <div>
                <h3 class="card-title">Today's Focus</h3>
                <div class="kpi-big-num mt-xs">${Utils.formatDuration(todayMins)}</div>
                <p class="muted text-xs">of ${Utils.formatDuration(targetMins)} goal</p>
              </div>
              ${Components.kpiRingSvg(pct, pct >= 100 ? 'success' : 'primary')}
            </div>
            <button type="button" class="btn btn-primary btn-sm btn-full" data-nav="#timer">
              ${Components.iconSvg('timer', 16)} Start Focus
            </button>
          </div>

          <div class="card hero-kpi-card ${openVisit ? 'card-success-soft' : ''}">
            <div class="hero-kpi-head">
              <div class="min-w-0">
                <div class="row gap-xs">
                  <span class="live-pulse-dot" style="${openVisit ? '' : 'background:var(--amber);box-shadow:0 0 0 3px var(--amber-soft)'}"></span>
                  <h3 class="card-title truncate">${openVisit ? 'In Hall' : 'Library Seat'}</h3>
                </div>
                <div class="kpi-big-num mt-xs">${Utils.escapeHtml(student.seat)}</div>
                <p class="muted text-xs">${openVisit ? `Since ${Utils.formatClock(openVisit.checkIn)}` : `${freeSeats} free (${occPct}% full)`}</p>
              </div>
            </div>
            <button type="button" class="btn ${openVisit ? 'btn-success' : 'btn-amber'} btn-sm btn-full" data-nav="#scan">
              ${Components.iconSvg('qr', 16)} ${openVisit ? 'Pass / Out' : 'Scan / Book'}
            </button>
          </div>
        </div>

        <!-- 7-Day Study Consistency Chart -->
        <div class="card stack">
          <div class="row-between">
            <div>
              <h3 class="card-title">7-Day Study Consistency</h3>
              <p class="muted text-xs">Peak: <strong>${Utils.formatDuration(weekPeak)}</strong> · Daily avg: <strong>${Utils.formatDuration(weekAvg)}</strong></p>
            </div>
            <button type="button" class="link-btn" data-nav="#timer">Log Session</button>
          </div>
          ${Components.renderBarChart(weekChart)}
        </div>

        ${
          student.status !== 'approved'
            ? `
            <div class="card card-warning">
              <div class="row-between">
                <div>
                  <h3>Registration ${Utils.escapeHtml(student.status)}</h3>
                  <p class="muted text-xs">ID: ${Utils.escapeHtml(student.regId)} · Pending library desk verification.</p>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-nav="#register">Verify Demo</button>
              </div>
            </div>
          `
            : ''
        }

        <!-- Quick Actions -->
        <div>
          <h3 class="section-heading">Quick Actions</h3>
          <div class="quick-grid">
            <button type="button" class="quick-tile" id="qa-book-seat">
              <span class="quick-icon tone-indigo">${Components.iconSvg('seat', 18)}</span>
              <span>Seats</span>
            </button>
            <button type="button" class="quick-tile" data-nav="#timer">
              <span class="quick-icon tone-green">${Components.iconSvg('timer', 18)}</span>
              <span>Timer</span>
            </button>
            <button type="button" class="quick-tile" data-nav="#quiz">
              <span class="quick-icon tone-amber">${Components.iconSvg('bolt', 18)}</span>
              <span>Quiz XP</span>
            </button>
            <button type="button" class="quick-tile" data-nav="#leaderboard">
              <span class="quick-icon tone-purple">${Components.iconSvg('trophy', 18)}</span>
              <span>Ranks</span>
            </button>
            <button type="button" class="quick-tile" data-nav="#updates">
              <span class="quick-icon tone-rose">${Components.iconSvg('bell', 18)}</span>
              <span>News ${unread.length ? `(${unread.length})` : ''}</span>
            </button>
          </div>
        </div>

        <!-- Career & Research Pulse (Bento KPIs) -->
        <div class="stack" style="gap:10px">
          <div class="row-between">
            <h3 class="section-heading" style="margin:0">Career &amp; Research Pulse</h3>
            <button type="button" class="link-btn" data-nav="#career">Open Hub ›</button>
          </div>
          <div class="grid-2">
            ${Components.renderBentoKpi({
              icon: 'target',
              tone: 'indigo',
              badge: 'Goals',
              badgeClass: 'badge-you',
              value: careerGoals.filter((g) => g.status === 'Active').length,
              label: 'Active Goals',
              sub: `${careerGoals.filter((g) => g.status === 'Completed').length} completed`,
            })}
            ${Components.renderBentoKpi({
              icon: 'research',
              tone: 'green',
              badge: 'Research',
              badgeClass: 'badge-approved',
              value: researchPapers.length,
              label: 'Papers Logged',
              sub: `${researchPapers.filter((p) => p.status === 'Draft').length} in draft`,
            })}
            ${Components.renderBentoKpi({
              icon: 'briefcase',
              tone: 'amber',
              badge: 'Jobs',
              badgeClass: 'badge-pending',
              value: internships.filter((i) => i.status === 'Applied').length,
              label: 'Applications',
              sub: `${internships.length} total tracked`,
            })}
            ${Components.renderBentoKpi({
              icon: 'check-in',
              tone: 'purple',
              badge: alreadyCheckedIn ? 'Done' : 'Claim',
              badgeClass: alreadyCheckedIn ? 'badge-approved' : 'badge-pending',
              value: alreadyCheckedIn ? '✓' : `+${CONFIG.DAILY_CHECKIN_REWARD_XP}`,
              label: alreadyCheckedIn ? 'Daily Check-In' : 'Daily XP Bonus',
              sub: `${streakFreeze.remaining} streak freeze left`,
            })}
          </div>
        </div>

        <!-- Live Study Buddies (Studying Now) -->
        <div class="card stack">
          <div class="row-between">
            <div>
              <h3 class="card-title">Studying Now (${studyingNow.length} Peers Active)</h3>
              <p class="muted text-xs">Stay accountable with aspirants at home &amp; in the hall.</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-nav="#timer">Join Focus</button>
          </div>
          <div class="warriors-strip">
            ${studyingNow
              .map(
                (p) => `
              <div class="buddy-pill-card">
                <div class="row gap-xs">
                  <span class="live-pulse-dot"></span>
                  ${Components.avatarHtml(p.student.name, 30, 'primary')}
                  <div class="text-left min-w-0">
                    <strong class="text-xs truncate" style="display:block">${Utils.escapeHtml(p.student.name.split(' ')[0])}</strong>
                    <span class="muted" style="font-size:10.5px">${Utils.escapeHtml(p.activity)}</span>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Today's Goals (linked to Pomodoro Timer) -->
        <div class="card">
          <div class="row-between mb-sm">
            <h3 class="card-title">Today's Goals (${doneGoals}/${goals.length})</h3>
            <button type="button" class="link-btn" id="home-add-goal-toggle">+ Add</button>
          </div>
          <form id="home-goal-form" class="stack hidden mb-sm">
            <div class="grid-2">
              <input type="text" id="home-goal-input" class="input" placeholder="Task (e.g. Revise SQL joins)" maxlength="80" />
              <input type="text" id="home-goal-subject" class="input" placeholder="Subject (e.g. Core CS)" maxlength="30" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add Goal</button>
          </form>
          ${
            goals.length
              ? `<div class="goal-list">
                  ${goals
                    .map(
                      (g) => `
                    <div class="goal-item ${g.done ? 'is-done' : ''}">
                      <button type="button" class="goal-check" data-toggle-goal="${g.id}" aria-label="Toggle goal">
                        <span class="check-circle">${g.done ? Components.iconSvg('check', 13) : ''}</span>
                        <span class="goal-text">${Utils.escapeHtml(g.text)} <small class="muted">(${Utils.escapeHtml(g.subject || 'General')})</small></span>
                      </button>
                      <button type="button" class="icon-btn-sm" data-delete-goal="${g.id}" aria-label="Delete goal">
                        ${Components.iconSvg('trash', 15)}
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : '<p class="muted text-sm">No goals added for today yet.</p>'
          }
        </div>

        <!-- News & Library Updates Preview -->
        <div class="card">
          <div class="row-between mb-sm">
            <h3 class="card-title">News &amp; Library Updates</h3>
            <button type="button" class="link-btn" data-nav="#updates">All Feed</button>
          </div>
          ${
            unread.length
              ? unread
                  .slice(0, 2)
                  .map(
                    (a) => `
                  <button type="button" class="update-preview" data-open-update="${a.id}">
                    <span class="unread-dot"></span>
                    <div class="flex-1 text-left">
                      <strong>${Utils.escapeHtml(a.title)}</strong>
                      <p class="muted text-xs">${a.category === 'news' ? 'Exam &amp; Career News' : Utils.escapeHtml(lib.shortName)} · ${Utils.formatDateTime(a.createdAt)}</p>
                    </div>
                    <span class="badge ${a.priority === 'urgent' ? 'badge-rejected' : 'badge-you'}">${a.category === 'news' ? 'News' : 'Notice'}</span>
                  </button>
                `
                  )
                  .join('')
              : '<p class="muted text-sm">You are caught up on all library &amp; exam updates.</p>'
          }
        </div>

        <!-- Wall of Warriors -->
        <div>
          <div class="row-between mb-sm">
            <h3 class="section-heading" style="margin:0">Wall of Warriors (${Utils.escapeHtml(lib.shortName)})</h3>
            <button type="button" class="link-btn" data-nav="#leaderboard">Full Board</button>
          </div>
          <div class="warriors-strip">
            ${topWarriors
              .map(
                (entry, idx) => `
              <button type="button" class="warrior-card" data-nav="#leaderboard">
                ${Components.avatarHtml(entry.student.name, 44, idx === 0 ? 'gold' : 'primary')}
                <strong class="truncate">${Utils.escapeHtml(entry.student.name.split(' ')[0])}</strong>
                <span class="muted text-xs">${Utils.formatDuration(entry.metrics.scoreMinutes)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#home-lib-info-btn').addEventListener('click', () => {
      Components.openLibraryInfoModal();
    });

    container.querySelector('#home-edit-exam-btn').addEventListener('click', () => {
      container.querySelector('#home-exam-form').classList.toggle('hidden');
    });

    container.querySelector('#cancel-exam-btn').addEventListener('click', () => {
      container.querySelector('#home-exam-form').classList.add('hidden');
    });

    container.querySelector('#home-exam-form').addEventListener('submit', (e) => {
      e.preventDefault();
      Store.updateStudentExam(student.id, {
        goal: container.querySelector('#exam-goal-input').value.trim(),
        examDate: container.querySelector('#exam-date-input').value,
      });
      Utils.showToast('Exam target updated ✓');
      renderHome(container);
    });

    container.querySelector('#qa-book-seat').addEventListener('click', () => {
      if (StudyPass.Features.setScanTab) StudyPass.Features.setScanTab('seats');
      StudyPass.Router.go('#scan');
    });

    const goalToggleBtn = container.querySelector('#home-add-goal-toggle');
    const goalForm = container.querySelector('#home-goal-form');
    const goalInput = container.querySelector('#home-goal-input');

    goalToggleBtn.addEventListener('click', () => {
      goalForm.classList.toggle('hidden');
      if (!goalForm.classList.contains('hidden')) goalInput.focus();
    });

    goalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = goalInput.value.trim();
      const subject = container.querySelector('#home-goal-subject').value.trim() || 'General';
      if (!text) return;
      Store.addGoal(student.id, text, subject);
      Utils.showToast('Goal added');
      renderHome(container);
    });

    container.querySelectorAll('[data-toggle-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.toggleGoal(btn.dataset.toggleGoal);
        renderHome(container);
      });
    });

    container.querySelectorAll('[data-delete-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteGoal(btn.dataset.deleteGoal);
        renderHome(container);
      });
    });

    container.querySelectorAll('[data-open-update]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.markAnnouncementRead(btn.dataset.openUpdate, student.id);
        StudyPass.Router.go('#updates');
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderHome = renderHome;
})(window);
