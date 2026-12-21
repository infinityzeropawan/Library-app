(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function renderLogin(container) {
    const { Store, Utils, Components } = StudyPass;
    const libraries = Store.getLibraries();
    const lib = Store.getCurrentLibrary() || libraries[0];

    container.innerHTML = `
      <div class="stack login-screen">
        <div class="dream-card" style="padding:22px 18px">
          <div class="dream-copy">
            <span class="dream-kicker">STUDYPASS · CONNECTED LIBRARY APP</span>
            <h2>${Utils.escapeHtml(lib.name)}</h2>
            <p>${Utils.escapeHtml(lib.city)} · QR Attendance · Seats · Focus · Career</p>
          </div>
          <div class="dream-shield">${Components.iconSvg('shield', 28)}</div>
        </div>

        <form id="student-login-form" class="card stack" novalidate>
          <div>
            <h2 class="card-title">Student Sign In</h2>
            <p class="muted text-xs mt-xs">Use your Roll No, Email, or Phone + 4-digit PIN.</p>
          </div>

          <div class="field">
            <label for="login-library">Your Library</label>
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
            <input id="login-id" name="identifier" class="input" type="text" placeholder="e.g. 23CSEA101 or rahul.verma@studypass.edu" required />
          </div>

          <div class="field">
            <label for="login-pin">4-Digit PIN</label>
            <input id="login-pin" name="pin" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="1234" required />
          </div>

          <span class="field-error" id="login-err"></span>

          <button type="submit" class="btn btn-primary btn-full">Sign In to StudyPass</button>
          <button type="button" class="btn btn-ghost btn-full" data-nav="#register">
            New Student? Register for Library Pass
          </button>
        </form>

        <div class="card stack">
          <div class="row-between">
            <h3 class="card-title">Quick Student Demo Access</h3>
            <span class="badge badge-you">1-Click</span>
          </div>
          <p class="muted text-xs">Jump straight into the full student dashboard for a live demo:</p>
          <button type="button" class="btn btn-primary btn-sm btn-full" id="demo-login-approved">
            Continue as Rahul Verma (Approved Member)
          </button>
          <button type="button" class="btn btn-ghost btn-sm btn-full" id="demo-login-pending">
            Preview Pending Member State (Yash Malhotra)
          </button>
        </div>
      </div>
    `;

    const form = container.querySelector('#student-login-form');
    const errEl = container.querySelector('#login-err');
    const libSel = container.querySelector('#login-library');

    libSel.addEventListener('change', () => {
      const student = Store.getCurrentStudent();
      if (student) {
        Store.switchStudentLibrary(student.id, libSel.value);
      }
      renderLogin(container);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errEl.textContent = '';
      const res = Store.authenticateStudent(form.identifier.value, form.pin.value);
      if (!res.ok) {
        errEl.textContent = res.reason;
        return;
      }
      Store.switchStudentLibrary(res.student.id, libSel.value);
      Utils.showToast(`Welcome back, ${res.student.name.split(' ')[0]}!`);
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#home');
    });

    container.querySelector('#demo-login-approved').addEventListener('click', () => {
      const s = Store.loginDemoStudent('stu_1');
      if (s) {
        Store.switchStudentLibrary(s.id, libSel.value);
        Utils.showToast(`Signed in as ${s.name}`);
      }
      StudyPass.App.refreshChrome();
      StudyPass.Router.go('#home');
    });

    container.querySelector('#demo-login-pending').addEventListener('click', () => {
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
