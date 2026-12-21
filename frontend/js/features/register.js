(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function renderRegister(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const current = Store.isLoggedIn() ? Store.getCurrentStudent() : null;
    const libraries = Store.getLibraries();

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Library Registration</h1>
            <p class="muted text-sm">Register your student pass to unlock QR check-in &amp; seat booking.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="${current ? '#home' : '#login'}">Back</button>
        </div>

        ${
          current
            ? `
            <div class="card">
              <div class="row-between">
                <div>
                  <span class="muted text-xs">Active Profile Status</span>
                  <h3 class="mt-xs">${Utils.escapeHtml(current.name)} (${Utils.escapeHtml(current.rollNo)})</h3>
                  <p class="muted text-xs">Reg ID: ${Utils.escapeHtml(current.regId)} · ${Utils.escapeHtml(current.section)}</p>
                </div>
                ${Components.statusBadge(current.status)}
              </div>
              ${
                current.status === 'pending'
                  ? `<p class="text-xs mt-sm" style="color:var(--amber)">Pending verification by your library desk software.</p>
                     <button type="button" class="btn btn-success btn-sm mt-xs" id="reg-demo-verify-btn">Simulate Desk Approval (Demo)</button>`
                  : ''
              }
              ${
                current.status === 'rejected'
                  ? '<p class="text-xs mt-sm" style="color:var(--danger)">This registration was rejected. Submit a new registration below.</p>'
                  : ''
              }
            </div>
          `
            : ''
        }

        <div id="reg-success-box" class="card card-success-soft hidden"></div>

        <form id="register-form" class="card stack" novalidate>
          <h3 class="card-title">New Student Registration</h3>

          <div class="field">
            <label for="reg-library">Select Your Library *</label>
            <select id="reg-library" name="libraryId" class="input" required>
              ${libraries.map((l) => `<option value="${Utils.escapeHtml(l.id)}">${Utils.escapeHtml(l.name)} (${Utils.escapeHtml(l.city)})</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label for="reg-name">Full Name *</label>
            <input id="reg-name" name="name" class="input" type="text" placeholder="e.g. Aarav Sharma" required />
            <span class="field-error" data-err="name"></span>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="reg-roll">Roll No *</label>
              <input id="reg-roll" name="rollNo" class="input" type="text" placeholder="e.g. 24CSEA109" required />
              <span class="field-error" data-err="rollNo"></span>
            </div>
            <div class="field">
              <label for="reg-phone">Phone (10 digits) *</label>
              <input id="reg-phone" name="phone" class="input" type="tel" maxlength="10" placeholder="9876543210" required />
              <span class="field-error" data-err="phone"></span>
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="reg-email">Email *</label>
              <input id="reg-email" name="email" class="input" type="email" placeholder="name@college.edu" required />
              <span class="field-error" data-err="email"></span>
            </div>
            <div class="field">
              <label for="reg-pin">4-Digit Login PIN *</label>
              <input id="reg-pin" name="pin" class="input" type="password" inputmode="numeric" maxlength="4" value="1234" required />
              <span class="field-error" data-err="pin"></span>
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="reg-section">Section *</label>
              <select id="reg-section" name="section" class="input" required>
                <option value="">Select section</option>
                ${CONFIG.SECTIONS.map((sec) => `<option value="${Utils.escapeHtml(sec)}">${Utils.escapeHtml(sec)}</option>`).join('')}
              </select>
              <span class="field-error" data-err="section"></span>
            </div>
            <div class="field">
              <label for="reg-year">Year *</label>
              <select id="reg-year" name="year" class="input" required>
                <option value="">Select year</option>
                ${CONFIG.YEARS.map((y) => `<option value="${Utils.escapeHtml(y)}">${Utils.escapeHtml(y)}</option>`).join('')}
              </select>
              <span class="field-error" data-err="year"></span>
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="reg-goal">Study Goal (optional)</label>
              <input id="reg-goal" name="goal" class="input" type="text" placeholder="e.g. GATE CS 2027" />
            </div>
            <div class="field">
              <label for="reg-exam-date">Target Exam Date</label>
              <input id="reg-exam-date" name="examDate" class="input" type="date" />
            </div>
          </div>

          <label class="checkbox-row">
            <input type="checkbox" id="reg-consent" name="consent" />
            <span>I agree to follow StudyHall quiet-zone rules and fair QR attendance tracking.</span>
          </label>
          <span class="field-error" data-err="consent"></span>

          <button type="submit" class="btn btn-primary btn-full">Submit Registration</button>
        </form>
      </div>
    `;

    const form = container.querySelector('#register-form');
    const successBox = container.querySelector('#reg-success-box');

    function setError(field, msg) {
      const el = form.querySelector(`[data-err="${field}"]`);
      if (el) el.textContent = msg || '';
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        libraryId: form.libraryId.value,
        name: form.name.value.trim(),
        rollNo: form.rollNo.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        pin: form.pin.value.trim(),
        section: form.section.value,
        year: form.year.value,
        goal: form.goal.value.trim(),
        examDate: form.examDate.value || null,
        consent: form.consent.checked,
      };

      let valid = true;
      ['name', 'rollNo', 'email', 'phone', 'pin', 'section', 'year', 'consent'].forEach((f) => setError(f, ''));

      if (data.name.length < 2) {
        setError('name', 'Please enter your full name.');
        valid = false;
      }
      if (!data.rollNo) {
        setError('rollNo', 'Roll number is required.');
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        setError('email', 'Enter a valid email address.');
        valid = false;
      }
      if (!/^\d{10}$/.test(data.phone)) {
        setError('phone', 'Enter a valid 10-digit mobile number.');
        valid = false;
      }
      if (!/^\d{4}$/.test(data.pin)) {
        setError('pin', 'Enter a 4-digit numeric PIN.');
        valid = false;
      }
      if (!data.section) {
        setError('section', 'Choose your section.');
        valid = false;
      }
      if (!data.year) {
        setError('year', 'Choose your academic year.');
        valid = false;
      }
      if (!data.consent) {
        setError('consent', 'Please accept the library consent checkbox.');
        valid = false;
      }

      if (!valid) return;

      const created = Store.registerStudent(data);
      form.reset();
      Utils.showToast('Registration submitted!');
      successBox.classList.remove('hidden');
      successBox.innerHTML = `
        <div class="stack" style="gap:6px">
          <div class="row-between">
            <h3>Registration Submitted!</h3>
            ${Components.statusBadge(created.status)}
          </div>
          <p class="text-sm">Your Registration ID: <strong>${Utils.escapeHtml(created.regId)}</strong></p>
          <p class="muted text-xs">Sent to your library desk software for approval. Once approved, QR check-in and leaderboards unlock automatically.</p>
          <div class="row gap-xs mt-xs">
            <button type="button" class="btn btn-success btn-sm" id="reg-simulate-approve">Simulate Desk Approval (Demo)</button>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="#home">Go to Home</button>
          </div>
        </div>
      `;
      successBox.querySelector('#reg-simulate-approve').addEventListener('click', () => {
        Store.updateStudentStatus(created.id, 'approved');
        Utils.showToast(`${created.name} approved! QR scan unlocked ✓`);
        StudyPass.App.refreshChrome();
        StudyPass.Router.go('#home');
      });
      StudyPass.App.refreshChrome();
    });

    const verifyBtn = container.querySelector('#reg-demo-verify-btn');
    if (verifyBtn && current) {
      verifyBtn.addEventListener('click', () => {
        Store.updateStudentStatus(current.id, 'approved');
        Utils.showToast('Membership approved! QR check-in unlocked ✓');
        renderRegister(container);
      });
    }
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderRegister = renderRegister;
})(window);
