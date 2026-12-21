(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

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

    const verifiedVisits = attendance.filter((a) => a.studentId === student.id && a.verified).length;
    const earnedBadges = CONFIG.BADGES.map((b) => ({
      ...b,
      earned: b.check(student, verifiedVisits),
    }));
    const allVault = Store.getVault(student.id);
    const filteredVault = vaultSearch
      ? allVault.filter(
          (v) =>
            v.title.toLowerCase().includes(vaultSearch.toLowerCase()) ||
            v.subject.toLowerCase().includes(vaultSearch.toLowerCase())
        )
      : allVault;

    const receipts = Store.getReceipts(student.id);
    const mockTests = Store.getMockTests(student.id);
    const scoreSeries = mockTests.map((m) => Math.round((m.score / Math.max(1, m.maxScore)) * 100));
    const latestMock = mockTests[mockTests.length - 1];

    const safeCardIndex = allVault.length ? cardIndex % allVault.length : 0;
    const activeCard = allVault[safeCardIndex] || null;

    container.innerHTML = `
      <div class="stack">
        <!-- Study Passport Card (Branded with Student's Library) -->
        <div class="passport-card">
          <div class="row-between">
            <span class="dream-kicker" style="color:var(--amber)">STUDY PASSPORT · ${Utils.escapeHtml(lib.shortName.toUpperCase())}</span>
            ${Components.statusBadge(student.status)}
          </div>
          <div class="row gap-md mt-sm">
            ${Components.avatarHtml(student.name, 62, 'gold')}
            <div class="flex-1 min-w-0">
              <h2 class="truncate">${Utils.escapeHtml(student.name)}</h2>
              <p class="text-xs muted">${Utils.escapeHtml(student.section)} · ${Utils.escapeHtml(student.year)} · Seat ${Utils.escapeHtml(student.seat)}</p>
              <p class="text-xs mt-xs">${Utils.escapeHtml(student.goal)} ${student.isAlumni ? '· 🎓 Alumni Mentor' : ''}</p>
            </div>
          </div>
          <div class="passport-stats">
            <div><strong>${Utils.formatDuration(student.totalMinutes)}</strong><span>Study Time</span></div>
            <div><strong>${student.bestStreak || student.streak}d</strong><span>Best Streak</span></div>
            <div><strong>${student.quizXP || 0}</strong><span>Quiz XP</span></div>
          </div>
        </div>

        <!-- Study Wrapped Preview Banner -->
        <button type="button" class="wrapped-banner" id="profile-wrapped-btn">
          <span class="quick-icon" style="background:rgba(11,18,32,0.16);color:#0b1220">${Components.iconSvg('star', 18)}</span>
          <div class="flex-1 text-left">
            <strong>Your ${new Date().getFullYear()} Study Wrapped</strong>
            <p class="text-xs" style="opacity:0.85">${Utils.formatDuration(student.totalMinutes)} logged · Tap for milestone card</p>
          </div>
          ${Components.iconSvg('chevron', 18)}
        </button>

        <!-- Post-Library Retention: Alumni Mode -->
        <div class="card row-between">
          <div class="flex-1">
            <h3 class="card-title">${student.isAlumni ? 'Alumni Mentor Active' : 'Left Library / Exam Cleared?'}</h3>
            <p class="muted text-xs">Keep your Study Passport, Mock Tracker, Flashcards &amp; Exam News forever.</p>
          </div>
          <button type="button" class="btn ${student.isAlumni ? 'btn-amber' : 'btn-ghost'} btn-sm" id="toggle-alumni-btn">
            ${student.isAlumni ? 'Alumni ✓' : 'Alumni Mode'}
          </button>
        </div>

        <!-- Mock Test & Score Progress Tracker -->
        <div class="card stack">
          <div class="row-between">
            <div>
              <h3 class="card-title">Mock Test Score Tracker</h3>
              <p class="muted text-xs">${latestMock ? `Latest: ${Utils.escapeHtml(latestMock.title)} (${latestMock.score}/${latestMock.maxScore})` : 'Track exam mock progress over time'}</p>
            </div>
            <button type="button" class="link-btn" id="toggle-mock-form">+ Log Score</button>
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
                    .slice(0, 3)
                    .map(
                      (m) => `
                    <div class="history-row">
                      <div>
                        <strong>${Utils.escapeHtml(m.title)}</strong>
                        <p class="muted text-xs">${Utils.escapeHtml(m.date)}</p>
                      </div>
                      <span class="badge badge-approved">${m.score}/${m.maxScore} (${Math.round((m.score / m.maxScore) * 100)}%)</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <!-- Achievements Grid -->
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

        <!-- Mistake & Revision Vault + Flashcards -->
        <div class="card stack">
          <div class="row-between">
            <div>
              <h3 class="card-title">Revision Vault &amp; Flashcards</h3>
              <p class="muted text-xs">Search notes or flip spaced-repetition cards.</p>
            </div>
            <button type="button" class="link-btn" id="toggle-vault-form">+ Add</button>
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

        <!-- Connected Library Details & Receipts -->
        <div class="card stack">
          <div class="row-between">
            <div>
              <h3 class="card-title">${Utils.escapeHtml(lib.name)}</h3>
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
                        <p class="muted text-xs">${Utils.escapeHtml(r.plan)}</p>
                      </div>
                      <div style="text-align:right">
                        <strong>${Utils.escapeHtml(r.amount)}</strong>
                        <div><span class="badge badge-approved">${Utils.escapeHtml(r.status)}</span></div>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : '<p class="muted text-xs">Trial membership active. Receipts appear here after renewal.</p>'
          }
        </div>

        <!-- Report Issue / Lost & Found -->
        <form id="profile-feedback-form" class="card stack">
          <h3 class="card-title">Report Issue / Lost &amp; Found</h3>
          <p class="muted text-xs">Sent straight to ${Utils.escapeHtml(lib.shortName)} desk software.</p>
          <select id="fb-category" class="input">
            <option value="Wi-Fi / Power">Wi-Fi / Power</option>
            <option value="Seat / AC">Seat / AC</option>
            <option value="Lost & Found">Lost &amp; Found</option>
            <option value="Suggestion">Suggestion</option>
          </select>
          <textarea id="fb-msg" class="input" rows="2" placeholder="Describe the issue..." required></textarea>
          <button type="submit" class="btn btn-ghost btn-sm">Send to Library Desk</button>
        </form>

        <!-- Library Software API Integration Readiness (for Developer / Client Pitch) -->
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

        <!-- Account Switcher, Logout & Reset -->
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
      </div>
    `;

    container.querySelector('#profile-lib-btn').addEventListener('click', () => {
      Components.openLibraryInfoModal();
    });

    container.querySelector('#profile-wrapped-btn').addEventListener('click', () => {
      Components.celebrateUnlock({
        icon: 'star',
        label: `${Utils.formatDuration(student.totalMinutes)} Study Wrapped`,
        desc: `${lib.shortName} · Best streak: ${student.bestStreak || student.streak}d · ${student.quizXP || 0} Quiz XP`,
      });
    });

    container.querySelector('#toggle-alumni-btn').addEventListener('click', () => {
      const updated = Store.toggleAlumni(student.id);
      Utils.showToast(updated && updated.isAlumni ? 'Alumni Mentor mode enabled 🎓' : 'Switched back to Student mode');
      renderProfile(container);
    });

    container.querySelector('#toggle-mock-form').addEventListener('click', () => {
      container.querySelector('#mock-score-form').classList.toggle('hidden');
    });

    container.querySelector('#mock-score-form').addEventListener('submit', (e) => {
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

    const fcSoon = container.querySelector('#fc-review-soon');
    if (fcSoon && activeCard) {
      fcSoon.addEventListener('click', () => {
        Store.reviewFlashcard(activeCard.id, false);
        cardIndex += 1;
        cardFlipped = false;
        Utils.showToast('Scheduled for 1-day review');
        renderProfile(container);
      });
    }

    const fcGotIt = container.querySelector('#fc-got-it');
    if (fcGotIt && activeCard) {
      fcGotIt.addEventListener('click', () => {
        Store.reviewFlashcard(activeCard.id, true);
        cardIndex += 1;
        cardFlipped = false;
        Utils.showToast('Marked mastered! Interval extended ✓');
        renderProfile(container);
      });
    }

    const vaultToggle = container.querySelector('#toggle-vault-form');
    const vaultForm = container.querySelector('#vault-form');
    vaultToggle.addEventListener('click', () => {
      vaultForm.classList.toggle('hidden');
    });

    vaultForm.addEventListener('submit', (e) => {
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
        Store.deleteVaultNote(btn.dataset.deleteVault);
        renderProfile(container);
      });
    });

    container.querySelector('#profile-feedback-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = container.querySelector('#fb-msg').value.trim();
      if (!msg) return;
      Store.submitFeedback(student.id, {
        category: container.querySelector('#fb-category').value,
        message: msg,
      });
      container.querySelector('#fb-msg').value = '';
      Utils.showToast('Sent to Library Desk ✓');
    });

    container.querySelector('#switch-student-select').addEventListener('change', (e) => {
      Store.setCurrentUser(e.target.value);
      Utils.showToast('Switched active student');
      StudyPass.App.refreshChrome();
      renderProfile(container);
    });

    container.querySelector('#profile-logout-btn').addEventListener('click', () => {
      Store.logout();
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#login');
    });

    container.querySelector('#reset-demo-btn').addEventListener('click', () => {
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
