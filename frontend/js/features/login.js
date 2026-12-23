(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let showPin = false;

  function renderLogin(container) {
    const { Store, Utils, Components } = StudyPass;
    const libraries = Store.getLibraries();
    const lib = Store.getCurrentLibrary() || libraries[0];
    const students = Store.getStudents();
    const activeInLib = students.filter((s) => s.libraryId === lib.id && s.status === 'approved').length;
    const freeSeats = Math.max(0, (lib.totalSeats || 40) - (lib.occupiedSeats || 0));

    container.innerHTML = `
      <div class="login-screen">
        <div class="auth-split">
          <!-- Left Showcase & Live Campus Pulse -->
          <section class="auth-showcase" aria-label="Apex Study Hall Overview">
            <div>
              <span class="auth-eyebrow">
                <span class="auth-live-dot"></span>
                CONNECTED STUDENT OS · ${Utils.escapeHtml(lib.city.toUpperCase())}
              </span>
              <h1 class="auth-headline">${Utils.escapeHtml(lib.name)}</h1>
              <p class="auth-subcopy">
                One Digital Study Passport for QR library check-ins, deep-work Pomodoro analytics, spaced-repetition flashcards, competitive mock tests, and your career portfolio.
              </p>
            </div>

            <div class="auth-feature-grid">
              <div class="auth-feature-pill">
                <strong>⚡ QR Pass &amp; Seat Info</strong>
                <span>Instant check-in + hall Wi-Fi</span>
              </div>
              <div class="auth-feature-pill">
                <strong>⏱ Focus &amp; Streaks</strong>
                <span>28-day heatmap &amp; daily goals</span>
              </div>
              <div class="auth-feature-pill">
                <strong>🧠 Vault &amp; Mocks</strong>
                <span>GATE · SSC · UPSC prep &amp; cards</span>
              </div>
              <div class="auth-feature-pill">
                <strong>🚀 Career &amp; Alumni</strong>
                <span>Projects, internships &amp; PDF CV</span>
              </div>
            </div>

            <div class="auth-lib-pulse">
              <div class="min-w-0">
                <strong style="font-size:13px;display:block" class="truncate">${Utils.escapeHtml(lib.shortName)} Live Status</strong>
                <span style="font-size:11.5px;color:rgba(244,245,252,0.78)">
                  ${freeSeats}/${lib.totalSeats} seats open · ${Utils.escapeHtml(lib.crowdLevel)} · ${activeInLib} verified peers
                </span>
              </div>
              <span class="pill" style="background:rgba(255,255,255,0.16);color:#fff;flex-shrink:0">
                ${Utils.escapeHtml(lib.timings.split(' ')[0] || 'Open')}
              </span>
            </div>
          </section>

          <!-- Right Sign-In & 1-Click Demo Access -->
          <div class="stack" style="gap:14px">
            <form id="student-login-form" class="card auth-panel stack" novalidate>
              <div class="row-between">
                <div>
                  <h2 style="font-size:20px;font-weight:800;letter-spacing:-0.02em">Welcome back</h2>
                  <p class="muted text-xs mt-xs">Sign in with your Roll No, Email, or Phone + 4-digit PIN.</p>
                </div>
                <span class="badge badge-you">Student</span>
              </div>

              <div class="field">
                <label for="login-library">Connected Study Library</label>
                <select id="login-library" class="input">
                  ${libraries
                    .map(
                      (l) =>
                        `<option value="${Utils.escapeHtml(l.id)}" ${l.id === lib.id ? 'selected' : ''}>${Utils.escapeHtml(l.name)} (${Utils.escapeHtml(l.city)})</option>`
                    )
                    .join('')}
                </select>
              </div>

              <div class="field">
                <label for="login-id">Roll No, Email, or Phone</label>
                <div class="auth-input-wrap">
                  <span class="auth-input-icon">${Components.iconSvg('user', 16)}</span>
                  <input
                    id="login-id"
                    name="identifier"
                    class="input"
                    type="text"
                    autocomplete="username"
                    aria-required="true"
                    aria-describedby="login-err"
                    placeholder="23CSEA101 or rahul.verma@studypass.edu"
                    required
                  />
                </div>
              </div>

              <div class="field">
                <div class="row-between">
                  <label for="login-pin">4-Digit PIN</label>
                  <span class="muted" style="font-size:11px">Demo PIN: <strong>1234</strong></span>
                </div>
                <div class="auth-input-wrap has-action">
                  <span class="auth-input-icon">${Components.iconSvg('shield', 16)}</span>
                  <input
                    id="login-pin"
                    name="pin"
                    class="input"
                    type="${showPin ? 'text' : 'password'}"
                    inputmode="numeric"
                    maxlength="4"
                    autocomplete="current-password"
                    aria-required="true"
                    aria-describedby="login-err"
                    placeholder="••••"
                    required
                  />
                  <button type="button" class="auth-pin-toggle" id="toggle-pin-vis" aria-label="Toggle PIN visibility">
                    ${showPin ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <span class="field-error" id="login-err" role="alert"></span>

              <button type="submit" class="btn btn-primary btn-full">
                Sign In to ${Utils.escapeHtml(lib.shortName)} →
              </button>

              <div class="auth-divider">or</div>

              <button type="button" class="btn btn-ghost btn-full" data-nav="#register">
                New Student? Register for Library Pass
              </button>
            </form>

            <!-- Instant Demo Account Switcher -->
            <div class="card stack" style="gap:10px">
              <div class="row-between">
                <div>
                  <h3 class="card-title">Instant Live Demo Access</h3>
                  <p class="muted text-xs">Explore all features with pre-loaded study &amp; exam data</p>
                </div>
                <span class="pill pill-indigo">1-Click</span>
              </div>

              <button type="button" class="demo-profile-btn" id="demo-login-approved">
                ${Components.avatarHtml('Rahul Verma', 40, 'gold')}
                <div class="flex-1 min-w-0">
                  <div class="row gap-xs">
                    <strong class="truncate">Rahul Verma</strong>
                    <span class="badge badge-approved">Approved</span>
                  </div>
                  <p class="muted text-xs truncate">CSE-A · Seat A-01 · 14d Streak · GATE CS</p>
                </div>
                <span class="muted text-xs" style="font-weight:700">Open →</span>
              </button>

              <button type="button" class="demo-profile-btn" id="demo-login-pending">
                ${Components.avatarHtml('Yash Malhotra', 40, 'primary')}
                <div class="flex-1 min-w-0">
                  <div class="row gap-xs">
                    <strong class="truncate">Yash Malhotra</strong>
                    <span class="badge badge-pending">Pending</span>
                  </div>
                  <p class="muted text-xs truncate">Preview new member approval state</p>
                </div>
                <span class="muted text-xs" style="font-weight:700">Preview →</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const form = container.querySelector('#student-login-form');
    const errEl = container.querySelector('#login-err');
    const libSel = container.querySelector('#login-library');
    const idInput = container.querySelector('#login-id');
    const pinInput = container.querySelector('#login-pin');

    container.querySelector('#toggle-pin-vis')?.addEventListener('click', () => {
      showPin = !showPin;
      if (pinInput) {
        pinInput.type = showPin ? 'text' : 'password';
      }
      const btn = container.querySelector('#toggle-pin-vis');
      if (btn) btn.textContent = showPin ? 'Hide' : 'Show';
    });

    libSel?.addEventListener('change', () => {
      const student = Store.getCurrentStudent();
      if (student) {
        Store.switchStudentLibrary(student.id, libSel.value);
      }
      renderLogin(container);
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (errEl) errEl.textContent = '';
      if (idInput) idInput.removeAttribute('aria-invalid');
      if (pinInput) pinInput.removeAttribute('aria-invalid');

      const res = Store.authenticateStudent(form.identifier.value, form.pin.value);
      if (!res.ok) {
        if (errEl) errEl.textContent = res.reason;
        idInput?.setAttribute('aria-invalid', 'true');
        pinInput?.setAttribute('aria-invalid', 'true');
        return;
      }
      Store.switchStudentLibrary(res.student.id, libSel.value);
      Utils.showToast(`Welcome back, ${res.student.name.split(' ')[0]}!`);
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#home');
    });

    container.querySelector('#demo-login-approved')?.addEventListener('click', () => {
      const s = Store.loginDemoStudent('stu_1');
      if (s) {
        Store.switchStudentLibrary(s.id, libSel.value);
        Utils.showToast(`Signed in as ${s.name}`);
      }
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#home');
    });

    container.querySelector('#demo-login-pending')?.addEventListener('click', () => {
      const pending = Store.getStudents().find((x) => x.status === 'pending') || Store.getStudents()[0];
      if (pending) {
        Store.loginDemoStudent(pending.id);
        Utils.showToast(`Signed in as ${pending.name} (${pending.status})`, 'warning');
      }
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#home');
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderLogin = renderLogin;
})(window);
