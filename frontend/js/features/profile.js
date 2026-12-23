(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let profileTab = 'passport'; // 'passport' | 'personal' | 'tests' | 'library' | 'settings'
  let vaultTab = 'list';
  let vaultSearch = '';
  let cardIndex = 0;
  let cardFlipped = false;

  function renderProfile(container) {
    const { Store, Utils, Components, CONFIG, ApiClient } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();
    const students = Store.getStudents();
    const attendance = Store.getAttendance();

    if (!student) {
      container.innerHTML = Components.emptyState('No Profile', 'Sign in or register to view your Study Passport.', 'user');
      return;
    }

    const myAttendance = attendance.filter((a) => a.studentId === student.id);
    const verifiedVisits = myAttendance.filter((a) => a.verified).length;
    const earnedBadges = CONFIG.BADGES.map((b) => ({
      ...b,
      earned: b.check(student, verifiedVisits),
    }));
    const levelInfo = Utils.getStudentLevel(student);
    const todayMins = Utils.getTodayStudyMinutes(student.id, Store.getSessions());
    const weeklyMins = Utils.getWeeklyStudyMinutes(student.id, Store.getSessions());

    const allVault = Store.getVault(student.id);
    const filteredVault = vaultSearch
      ? allVault.filter(
          (v) =>
            v.title.toLowerCase().includes(vaultSearch.toLowerCase()) ||
            v.subject.toLowerCase().includes(vaultSearch.toLowerCase())
        )
      : allVault;

    const receipts = Store.getReceipts(student.id);
    const tickets = Store.getFeedback(student.id);
    const mockTests = Store.getMockTests(student.id);
    const scoreSeries = mockTests.map((m) => Math.round((m.score / Math.max(1, m.maxScore)) * 100));
    const latestMock = mockTests[mockTests.length - 1];

    const notifPrefs = Store.getNotificationPrefs(student.id);
    const privacy = Store.getPrivacySettings(student.id);

    const safeCardIndex = allVault.length ? cardIndex % allVault.length : 0;
    const activeCard = allVault[safeCardIndex] || null;

    container.innerHTML = `
      <div class="stack">
        <!-- 1. Student Passport Header -->
        <div class="passport-card">
          <div class="row-between">
            <span class="dream-kicker" style="color:var(--amber)">STUDY PASSPORT · ${Utils.escapeHtml(lib.shortName.toUpperCase())}</span>
            ${Components.statusBadge(student.status)}
          </div>
          <div class="row gap-md mt-sm">
            ${Components.avatarHtml(student.name, 62, 'gold')}
            <div class="flex-1 min-w-0">
              <h2 class="truncate">${Utils.escapeHtml(student.name)}</h2>
              <p class="text-xs muted">${Utils.escapeHtml(student.rollNo)} · ${Utils.escapeHtml(student.section)} · ${Utils.escapeHtml(student.year)} · Seat ${Utils.escapeHtml(student.seat)}</p>
              <p class="text-xs mt-xs">${Utils.escapeHtml(student.goal)} · Lv.${levelInfo.level} ${Utils.escapeHtml(levelInfo.title)}${student.isAlumni ? ' · 🎓 Alumni Mentor' : ''}</p>
            </div>
          </div>
          <div class="passport-stats">
            <div><strong>${Utils.formatDuration(student.totalMinutes)}</strong><span>Study Time</span></div>
            <div><strong>${student.bestStreak || student.streak}d</strong><span>Best Streak</span></div>
            <div><strong>${student.quizXP || 0}</strong><span>Quiz XP</span></div>
          </div>
        </div>

        <!-- Profile Section Switcher -->
        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${profileTab === 'passport' ? 'active' : ''}" data-profile-tab="passport">Analytics &amp; Badges</button>
          <button type="button" class="pill-tab ${profileTab === 'personal' ? 'active' : ''}" data-profile-tab="personal">Personal &amp; Academic</button>
          <button type="button" class="pill-tab ${profileTab === 'tests' ? 'active' : ''}" data-profile-tab="tests">Mocks &amp; Vault</button>
          <button type="button" class="pill-tab ${profileTab === 'library' ? 'active' : ''}" data-profile-tab="library">Attendance &amp; Fees</button>
          <button type="button" class="pill-tab ${profileTab === 'settings' ? 'active' : ''}" data-profile-tab="settings">Settings &amp; Security</button>
        </div>

        ${
          profileTab === 'passport'
            ? `
          <!-- 4. Study Analytics -->
          <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))">
            <div class="card kpi-card">
              <span class="muted text-xs">Today's Focus</span>
              <h2 class="mt-xs" style="color:var(--primary)">${Utils.formatDuration(todayMins)}</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">7-Day Weekly</span>
              <h2 class="mt-xs" style="color:var(--success)">${Utils.formatDuration(weeklyMins)}</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">Verified Visits</span>
              <h2 class="mt-xs">${verifiedVisits}</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">Level Progress</span>
              <h2 class="mt-xs" style="color:var(--amber)">Lv.${levelInfo.level} (${levelInfo.progressPct}%)</h2>
            </div>
          </div>

          <button type="button" class="wrapped-banner" id="profile-wrapped-btn">
            <span class="quick-icon" style="background:rgba(11,18,32,0.16);color:#0b1220">${Components.iconSvg('star', 18)}</span>
            <div class="flex-1 text-left">
              <strong>Your ${new Date().getFullYear()} Study Wrapped</strong>
              <p class="text-xs" style="opacity:0.85">${Utils.formatDuration(student.totalMinutes)} logged · Tap for milestone card</p>
            </div>
            ${Components.iconSvg('chevron', 18)}
          </button>

          <div class="card row-between">
            <div class="flex-1">
              <h3 class="card-title">${student.isAlumni ? 'Alumni Mentor Active' : 'Left Library / Exam Cleared?'}</h3>
              <p class="muted text-xs">Keep your Study Passport, Mock Tracker, Flashcards &amp; Exam News forever.</p>
            </div>
            <button type="button" class="btn ${student.isAlumni ? 'btn-amber' : 'btn-ghost'} btn-sm" id="toggle-alumni-btn">
              ${student.isAlumni ? 'Alumni ✓' : 'Alumni Mode'}
            </button>
          </div>

          <!-- 6. Achievements -->
          <div class="card stack">
            <h3 class="card-title">Achievements (${earnedBadges.filter((b) => b.earned).length}/${earnedBadges.length})</h3>
            <div class="badge-grid">
              ${earnedBadges
                .map(
                  (b) => `
                <div class="badge-tile ${b.earned ? '' : 'is-locked'}" title="${Utils.escapeHtml(b.desc)}">
                  <div class="badge-icon">${Components.iconSvg(b.icon, 20)}</div>
                  <strong>${Utils.escapeHtml(b.label)}</strong>
                  <span class="muted text-xs">${b.earned ? 'Unlocked' : 'Locked'}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        ${
          profileTab === 'personal'
            ? `
          <div class="desk-grid-2">
            <!-- 2. Personal Information -->
            <form id="profile-personal-form" class="card stack">
              <h3 class="card-title">Personal Information</h3>
              <div class="field">
                <label class="label" for="pi-name">Full Name</label>
                <input id="pi-name" class="input" required value="${Utils.escapeHtml(student.name)}" />
              </div>
              <div class="field">
                <label class="label" for="pi-email">Email Address</label>
                <input id="pi-email" type="email" class="input" required value="${Utils.escapeHtml(student.email)}" />
              </div>
              <div class="field">
                <label class="label" for="pi-phone">Phone Number</label>
                <input id="pi-phone" type="tel" class="input" required value="${Utils.escapeHtml(student.phone)}" />
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Save Personal Info</button>
            </form>

            <!-- 3. Academic Information -->
            <form id="profile-academic-form" class="card stack">
              <h3 class="card-title">Academic Information</h3>
              <div class="grid-2">
                <div class="field">
                  <label class="label" for="ac-section">Section</label>
                  <select id="ac-section" class="input">
                    ${CONFIG.SECTIONS.map(
                      (sec) => `<option value="${sec}" ${student.section === sec ? 'selected' : ''}>${sec}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="field">
                  <label class="label" for="ac-year">Year / Track</label>
                  <select id="ac-year" class="input">
                    ${CONFIG.YEARS.map(
                      (y) => `<option value="${y}" ${student.year === y ? 'selected' : ''}>${y}</option>`
                    ).join('')}
                  </select>
                </div>
              </div>
              <div class="field">
                <label class="label" for="ac-goal">Primary Exam / Career Goal</label>
                <input id="ac-goal" class="input" required value="${Utils.escapeHtml(student.goal)}" />
              </div>
              <div class="field">
                <label class="label" for="ac-exam-date">Target Exam Date</label>
                <input id="ac-exam-date" type="date" class="input" value="${Utils.escapeHtml(student.examDate || '')}" />
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Save Academic Info</button>
            </form>
          </div>
        `
            : ''
        }

        ${
          profileTab === 'tests'
            ? `
          <!-- 5. Mock Test History -->
          <div class="card stack">
            <div class="row-between">
              <div>
                <h3 class="card-title">Mock Test History (${mockTests.length})</h3>
                <p class="muted text-xs">${latestMock ? `Latest: ${Utils.escapeHtml(latestMock.title)} (${latestMock.score}/${latestMock.maxScore})` : 'Track exam mock progress over time'}</p>
              </div>
              <div class="row gap-xs">
                <button type="button" class="link-btn" data-nav="#quiz">Timed Mocks →</button>
                <button type="button" class="link-btn" id="toggle-mock-form">+ Log Score</button>
              </div>
            </div>

            ${scoreSeries.length >= 2 ? `<div class="sparkline-box">${Utils.renderSparklineSvg(scoreSeries)}</div>` : ''}

            <form id="mock-score-form" class="stack hidden">
              <input type="text" id="mock-title" class="input" placeholder="Test name (e.g. SSC Mock #14)" required />
              <div class="grid-2">
                <input type="number" id="mock-score" class="input" placeholder="Score (e.g. 142)" required />
                <input type="number" id="mock-max" class="input" placeholder="Out of (e.g. 200)" value="100" required />
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Save Mock Score</button>
            </form>

            ${
              mockTests.length
                ? `<div class="list-divide">
                    ${mockTests
                      .slice()
                      .reverse()
                      .map(
                        (m) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.escapeHtml(m.title)}</strong>
                          <p class="muted text-xs">${Utils.escapeHtml(m.date)}</p>
                        </div>
                        <span class="badge badge-approved">${m.score}/${m.maxScore} (${Math.round((m.score / Math.max(1, m.maxScore)) * 100)}%)</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : '<p class="muted text-sm">No mock test scores yet.</p>'
            }
          </div>

          <!-- 7. Notes & Flashcards -->
          <div class="card stack">
            <div class="row-between">
              <div>
                <h3 class="card-title">Notes &amp; Flashcards (${allVault.length})</h3>
                <p class="muted text-xs">Quick preview or open Smart Revision Vault for tags &amp; history.</p>
              </div>
              <div class="row gap-xs">
                <button type="button" class="link-btn" data-nav="#vault">Full Vault →</button>
                <button type="button" class="link-btn" id="toggle-vault-form">+ Add</button>
              </div>
            </div>

            <div class="segmented">
              <button type="button" class="seg-btn ${vaultTab === 'list' ? 'active' : ''}" data-vault-tab="list">Notes (${allVault.length})</button>
              <button type="button" class="seg-btn ${vaultTab === 'flashcards' ? 'active' : ''}" data-vault-tab="flashcards">Flashcards</button>
            </div>

            ${
              vaultTab === 'list'
                ? `<input type="search" id="vault-search-input" class="input" placeholder="Search notes by topic or subject..." value="${Utils.escapeHtml(vaultSearch)}" />`
                : ''
            }

            <form id="vault-form" class="stack hidden">
              <div class="grid-2">
                <input type="text" id="vault-subject" class="input" placeholder="Subject (e.g. DSA)" required />
                <select id="vault-tag" class="input">
                  <option value="Revise in 1d">Revise in 1d</option>
                  <option value="Revise in 7d">Revise in 7d</option>
                  <option value="Revise in 21d">Revise in 21d</option>
                </select>
              </div>
              <input type="text" id="vault-title" class="input" placeholder="Front / Topic title" required />
              <textarea id="vault-note" class="input" rows="2" placeholder="Back / Formula or takeaway..."></textarea>
              <button type="submit" class="btn btn-primary btn-sm">Save Card</button>
            </form>

            ${
              vaultTab === 'flashcards'
                ? activeCard
                  ? `
                  <div class="flashcard ${cardFlipped ? 'is-flipped' : ''}" id="flashcard-box" role="button" tabindex="0" aria-label="Flip flashcard">
                    <div class="row-between" style="width:100%">
                      <span class="badge badge-you">${Utils.escapeHtml(activeCard.subject)}</span>
                      <span class="badge badge-pending">${Utils.escapeHtml(activeCard.reviewTag)}</span>
                    </div>
                    <div class="flashcard-body">
                      <span class="muted text-xs">${cardFlipped ? 'ANSWER / TAKEAWAY' : 'PROMPT (TAP TO FLIP)'}</span>
                      <h3 class="mt-xs">${Utils.escapeHtml(cardFlipped ? activeCard.note || activeCard.title : activeCard.title)}</h3>
                    </div>
                    <span class="muted text-xs">Card ${safeCardIndex + 1} of ${allVault.length}</span>
                  </div>
                  <div class="grid-2">
                    <button type="button" class="btn btn-ghost btn-sm" id="fc-review-soon">Review Soon (1d)</button>
                    <button type="button" class="btn btn-success btn-sm" id="fc-got-it">Got It (+Interval)</button>
                  </div>
                `
                  : '<p class="muted text-sm">Add at least one note to practice flashcards.</p>'
                : filteredVault.length
                ? `<div class="list-divide">
                    ${filteredVault
                      .map(
                        (v) => `
                      <div class="history-row">
                        <div class="flex-1">
                          <div class="row gap-xs">
                            <span class="badge badge-you">${Utils.escapeHtml(v.subject)}</span>
                            <span class="badge badge-pending">${Utils.escapeHtml(v.reviewTag)}</span>
                          </div>
                          <strong class="mt-xs" style="display:block">${Utils.escapeHtml(v.title)}</strong>
                          ${v.note ? `<p class="muted text-xs mt-xs">${Utils.escapeHtml(v.note)}</p>` : ''}
                        </div>
                        <button type="button" class="icon-btn-sm" data-delete-vault="${v.id}" aria-label="Delete note">
                          ${Components.iconSvg('trash', 15)}
                        </button>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : '<p class="muted text-sm">No matching notes found.</p>'
            }
          </div>
        `
            : ''
        }

        ${
          profileTab === 'library'
            ? `
          <!-- 8. Attendance Summary -->
          <div class="card stack">
            <div class="row-between">
              <div>
                <h3 class="card-title">Attendance (${myAttendance.length} check-ins)</h3>
                <p class="muted text-xs">Seat ${Utils.escapeHtml(student.seat)} · ${Utils.escapeHtml(student.shift || 'Full Day')}</p>
              </div>
              <button type="button" class="link-btn" data-nav="#scan">QR Scanner →</button>
            </div>
            ${
              myAttendance.length
                ? `<div class="list-divide">
                    ${myAttendance
                      .slice(0, 4)
                      .map(
                        (a) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.formatDateTime(a.checkIn)}</strong>
                          <p class="muted text-xs">${a.checkOut ? Utils.formatDuration(a.minutes) : 'Currently Checked In'}</p>
                        </div>
                        <span class="badge ${a.pendingSync ? 'badge-pending' : 'badge-approved'}">${a.pendingSync ? 'Pending Sync' : 'Verified'}</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : '<p class="muted text-sm">No attendance logs yet.</p>'
            }
          </div>

          <!-- 9. Membership & Payments -->
          <div class="card stack">
            <div class="row-between">
              <div>
                <h3 class="card-title">${Utils.escapeHtml(lib.name)} · Membership</h3>
                <p class="muted text-xs">${Utils.escapeHtml(student.planName || 'Monthly Pro')} · ${student.planDaysLeft ?? 18} days left</p>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="profile-lib-btn">Library Info</button>
            </div>
            ${
              receipts.length
                ? `<div class="list-divide">
                    ${receipts
                      .map(
                        (r) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.escapeHtml(r.month)}</strong>
                          <p class="muted text-xs">${Utils.escapeHtml(r.plan)} · ${Utils.escapeHtml(r.amount)}</p>
                        </div>
                        <div class="row gap-xs">
                          <span class="badge badge-approved">${Utils.escapeHtml(r.status)}</span>
                          <button type="button" class="btn btn-ghost btn-sm" data-profile-receipt="${r.id}">Receipt PDF</button>
                        </div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : '<p class="muted text-xs">Trial membership active. Receipts appear here after renewal.</p>'
            }
          </div>

          <!-- 10. Support Tickets -->
          <form id="profile-feedback-form" class="card stack">
            <div class="row-between">
              <h3 class="card-title">Support Tickets (${tickets.length})</h3>
              <button type="button" class="link-btn" data-nav="#scan">View All in Library →</button>
            </div>
            <select id="fb-category" class="input">
              <option value="Wi-Fi / Power">Wi-Fi / Power</option>
              <option value="Seat / AC">Seat / AC</option>
              <option value="Lost & Found">Lost &amp; Found</option>
              <option value="Suggestion">Suggestion</option>
            </select>
            <textarea id="fb-msg" class="input" rows="2" placeholder="Describe the issue..." required></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Submit Support Ticket</button>
            ${
              tickets.length
                ? `<div class="list-divide mt-xs">
                    ${tickets
                      .slice(0, 3)
                      .map(
                        (t) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.escapeHtml(t.category)}</strong>
                          <p class="muted text-xs">${Utils.escapeHtml(t.message)}</p>
                        </div>
                        <span class="badge badge-pending">${Utils.escapeHtml(t.status || 'open')}</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </form>
        `
            : ''
        }

        ${
          profileTab === 'settings'
            ? `
          <div class="desk-grid-2">
            <!-- 11. Notification Settings -->
            <div class="card stack">
              <h3 class="card-title">Notification Settings</h3>
              <div class="list-divide">
                ${[
                  ['goals', 'Goal Reminders'],
                  ['revision', 'Revision Reminders'],
                  ['exams', 'Exam Countdown Alerts'],
                  ['membership', 'Membership Expiry'],
                  ['announcements', 'Library Announcements & News'],
                  ['achievements', 'Achievement Notifications'],
                  ['groups', 'Study Group Invites'],
                  ['account', 'Account & Security Alerts'],
                ]
                  .map(
                    ([k, label]) => `
                  <label class="history-row" style="cursor:pointer">
                    <span class="text-sm">${label}</span>
                    <input type="checkbox" data-p-notif="${k}" ${notifPrefs[k] !== false ? 'checked' : ''} />
                  </label>
                `
                  )
                  .join('')}
              </div>
            </div>

            <!-- 12. Privacy & Security -->
            <div class="card stack">
              <h3 class="card-title">Privacy &amp; Security</h3>
              <div class="list-divide">
                ${[
                  ['showOnLeaderboard', 'Show my profile on Leaderboard'],
                  ['shareStudyStatus', 'Show active focus status to buddies'],
                  ['allowGroupInvites', 'Allow study group invitations'],
                  ['publicNotes', 'Allow sharing Revision Notes in Community'],
                ]
                  .map(
                    ([k, label]) => `
                  <label class="history-row" style="cursor:pointer">
                    <span class="text-sm">${label}</span>
                    <input type="checkbox" data-p-privacy="${k}" ${privacy[k] !== false ? 'checked' : ''} />
                  </label>
                `
                  )
                  .join('')}
              </div>
              <form id="profile-pin-form" class="stack mt-sm">
                <strong class="text-xs muted">Change 4-Digit Login PIN (Demo default: 1234)</strong>
                <div class="grid-2">
                  <input type="password" id="pin-current" class="input" maxlength="4" pattern="\\d{4}" placeholder="Current PIN" required />
                  <input type="password" id="pin-next" class="input" maxlength="4" pattern="\\d{4}" placeholder="New 4-digit PIN" required />
                </div>
                <button type="submit" class="btn btn-ghost btn-sm">Update PIN</button>
              </form>
            </div>
          </div>

          <!-- API Readiness -->
          <details class="card">
            <summary class="card-title" style="cursor:pointer">API Integration Status (Next.js + Prisma Ready)</summary>
            <p class="muted text-xs mt-xs">Mode: <strong>${CONFIG.USE_MOCK_API ? 'Local Demo Store' : 'Live API'}</strong> · Base: <code>${Utils.escapeHtml(CONFIG.API_BASE_URL)}</code></p>
            <div class="list-divide mt-sm">
              ${ApiClient.endpoints
                .map(
                  (ep) => `
                <div class="history-row">
                  <span class="badge badge-you">${ep.method}</span>
                  <code class="text-xs flex-1" style="margin-left:8px">${ep.path}</code>
                </div>
              `
                )
                .join('')}
            </div>
          </details>

          <!-- 13. Account Switcher, Logout & Reset -->
          <div class="card stack">
            <h3 class="card-title">Account &amp; Demo Controls</h3>
            <div class="field">
              <label for="switch-student-select">Quick Switch Student (Demo)</label>
              <select id="switch-student-select" class="input">
                ${students
                  .map(
                    (s) =>
                      `<option value="${s.id}" ${s.id === student.id ? 'selected' : ''}>${Utils.escapeHtml(s.name)} (${Utils.escapeHtml(s.section)} · ${s.status})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="grid-2">
              <button type="button" class="btn btn-ghost btn-sm" id="profile-logout-btn">
                ${Components.iconSvg('logout', 16)} Log Out
              </button>
              <button type="button" class="btn btn-danger btn-sm" id="reset-demo-btn">Reset Demo Data</button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    container.querySelectorAll('[data-profile-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profileTab = btn.dataset.profileTab;
        renderProfile(container);
      });
    });

    container.querySelector('#profile-lib-btn')?.addEventListener('click', () => {
      Components.openLibraryInfoModal();
    });

    container.querySelector('#profile-wrapped-btn')?.addEventListener('click', () => {
      Components.celebrateUnlock({
        icon: 'star',
        label: `${Utils.formatDuration(student.totalMinutes)} Study Wrapped`,
        desc: `${lib.shortName} · Best streak: ${student.bestStreak || student.streak}d · ${student.quizXP || 0} Quiz XP`,
      });
    });

    container.querySelector('#toggle-alumni-btn')?.addEventListener('click', () => {
      const updated = Store.toggleAlumni(student.id);
      Utils.showToast(updated && updated.isAlumni ? 'Alumni Mentor mode enabled 🎓' : 'Switched back to Student mode');
      renderProfile(container);
    });

    container.querySelector('#profile-personal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.updateStudentProfile(student.id, {
        name: container.querySelector('#pi-name').value.trim(),
        email: container.querySelector('#pi-email').value.trim(),
        phone: container.querySelector('#pi-phone').value.trim(),
      });
      Utils.showToast('Personal information updated ✓');
      StudyPass.App.refreshChrome();
      renderProfile(container);
    });

    container.querySelector('#profile-academic-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.updateStudentProfile(student.id, {
        section: container.querySelector('#ac-section').value,
        year: container.querySelector('#ac-year').value,
        goal: container.querySelector('#ac-goal').value.trim(),
        examDate: container.querySelector('#ac-exam-date').value || null,
      });
      Utils.showToast('Academic information updated ✓');
      StudyPass.App.refreshChrome();
      renderProfile(container);
    });

    container.querySelector('#toggle-mock-form')?.addEventListener('click', () => {
      container.querySelector('#mock-score-form')?.classList.toggle('hidden');
    });

    container.querySelector('#mock-score-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#mock-title').value.trim();
      const score = container.querySelector('#mock-score').value;
      const maxScore = container.querySelector('#mock-max').value;
      if (!title) return;
      Store.addMockTest(student.id, { title, score, maxScore });
      Utils.showToast('Mock score logged ✓');
      renderProfile(container);
    });

    container.querySelectorAll('[data-vault-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        vaultTab = btn.dataset.vaultTab;
        cardFlipped = false;
        renderProfile(container);
      });
    });

    const searchInput = container.querySelector('#vault-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        vaultSearch = e.target.value;
        renderProfile(container);
        const ref = container.querySelector('#vault-search-input');
        if (ref) {
          ref.focus();
          ref.setSelectionRange(vaultSearch.length, vaultSearch.length);
        }
      });
    }

    const fcBox = container.querySelector('#flashcard-box');
    if (fcBox) {
      const flip = () => {
        cardFlipped = !cardFlipped;
        renderProfile(container);
      };
      fcBox.addEventListener('click', flip);
      fcBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flip();
        }
      });
    }

    container.querySelector('#fc-review-soon')?.addEventListener('click', () => {
      if (!activeCard) return;
      Store.reviewFlashcard(activeCard.id, false);
      cardIndex += 1;
      cardFlipped = false;
      Utils.showToast('Scheduled for 1-day review');
      renderProfile(container);
    });

    container.querySelector('#fc-got-it')?.addEventListener('click', () => {
      if (!activeCard) return;
      Store.reviewFlashcard(activeCard.id, true);
      cardIndex += 1;
      cardFlipped = false;
      Utils.showToast('Marked mastered! Interval extended ✓');
      renderProfile(container);
    });

    container.querySelector('#toggle-vault-form')?.addEventListener('click', () => {
      container.querySelector('#vault-form')?.classList.toggle('hidden');
    });

    container.querySelector('#vault-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#vault-title').value.trim();
      if (!title) return;
      Store.addVaultNote(student.id, {
        subject: container.querySelector('#vault-subject').value,
        title,
        note: container.querySelector('#vault-note').value,
        reviewTag: container.querySelector('#vault-tag').value,
      });
      Utils.showToast('Saved to Revision Vault');
      renderProfile(container);
    });

    container.querySelectorAll('[data-delete-vault]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Components.openConfirm({
          title: 'Delete Vault Card?',
          message: 'Remove this note/flashcard from your Revision Vault?',
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: () => {
            Store.deleteVaultNote(btn.dataset.deleteVault);
            renderProfile(container);
          },
        });
      });
    });

    container.querySelectorAll('[data-profile-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = receipts.find((r) => r.id === btn.dataset.profileReceipt);
        if (rec && StudyPass.Features.openReceiptModal) {
          StudyPass.Features.openReceiptModal(rec, student, lib);
        }
      });
    });

    container.querySelector('#profile-feedback-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = container.querySelector('#fb-msg').value.trim();
      if (!msg) return;
      Store.submitFeedback(student.id, {
        category: container.querySelector('#fb-category').value,
        message: msg,
      });
      Utils.showToast('Support ticket submitted ✓');
      renderProfile(container);
    });

    container.querySelectorAll('[data-p-notif]').forEach((cb) => {
      cb.addEventListener('change', () => {
        Store.saveNotificationPrefs(student.id, { [cb.dataset.pNotif]: cb.checked });
        Utils.showToast('Notification setting updated');
        StudyPass.App.refreshChrome();
      });
    });

    container.querySelectorAll('[data-p-privacy]').forEach((cb) => {
      cb.addEventListener('change', () => {
        Store.savePrivacySettings(student.id, { [cb.dataset.pPrivacy]: cb.checked });
        Utils.showToast('Privacy setting updated ✓');
      });
    });

    container.querySelector('#profile-pin-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const cur = container.querySelector('#pin-current').value.trim();
      const nxt = container.querySelector('#pin-next').value.trim();
      const res = Store.updateStudentPin(student.id, cur, nxt);
      if (res.ok) {
        Utils.showToast('Login PIN updated ✓');
        renderProfile(container);
      } else {
        Utils.showToast(res.reason, 'error');
      }
    });

    container.querySelector('#switch-student-select')?.addEventListener('change', (e) => {
      Store.setCurrentUser(e.target.value);
      Utils.showToast('Switched active student');
      StudyPass.App.refreshChrome();
      renderProfile(container);
    });

    container.querySelector('#profile-logout-btn')?.addEventListener('click', () => {
      Store.logout();
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#login');
    });

    container.querySelector('#reset-demo-btn')?.addEventListener('click', () => {
      Components.openConfirm({
        title: 'Reset Demo Data?',
        message: 'Restores all 3 libraries, 33 students, seats, attendance, mock scores, and news.',
        confirmLabel: 'Reset All',
        danger: true,
        onConfirm: () => {
          Store.resetDemoData();
          Utils.showToast('Demo data restored');
          StudyPass.App.refreshChrome();
          StudyPass.Router.go('#login');
        },
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderProfile = renderProfile;
})(window);
