(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let tickHandle = null;
  let selectedTaskId = '';

  function stopTicker() {
    if (tickHandle) {
      global.clearInterval(tickHandle);
      tickHandle = null;
    }
  }

  function renderTimer(container) {
    stopTicker();
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in to use the study timer.', 'timer');
      return;
    }

    const goals = Store.getGoals(student.id);
    if (!selectedTaskId && goals.length) {
      const pending = goals.find((g) => !g.done) || goals[0];
      selectedTaskId = pending.id;
    }

    let state = Store.getTimerState() || {
      modeKey: 'focus',
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      running: false,
      startedAt: null,
    };

    const ringRadius = 104;
    const circumference = 2 * Math.PI * ringRadius;
    const soundPref = Store.getAmbientSound();

    function computeRemaining(st) {
      if (!st.running || !st.startedAt) return st.remainingSec;
      const elapsed = Math.floor((Date.now() - st.startedAt) / 1000);
      return Math.max(0, st.remainingSec - elapsed);
    }

    function getLinkedTask() {
      const goal = goals.find((g) => g.id === selectedTaskId);
      if (goal) return { subject: goal.subject || 'General', taskTitle: goal.text };
      return { subject: 'Deep Focus', taskTitle: 'General Study Session' };
    }

    function completeSession(st) {
      const mins = Math.max(1, Math.round(st.durationSec / 60));
      const startedIso = new Date(st.startedAt || Date.now() - st.durationSec * 1000).toISOString();
      const endedIso = new Date().toISOString();
      const linked = getLinkedTask();

      const res = Store.saveSession({
        studentId: student.id,
        minutes: mins,
        type: st.modeKey === 'focus' || st.modeKey === 'custom' ? 'focus' : 'break',
        subject: linked.subject,
        taskTitle: linked.taskTitle,
        startedAt: startedIso,
        endedAt: endedIso,
      });

      const resetState = {
        modeKey: st.modeKey,
        durationSec: st.durationSec,
        remainingSec: st.durationSec,
        running: false,
        startedAt: null,
      };
      Store.saveTimerState(resetState);
      Utils.AmbientAudio.stop();

      if (st.modeKey === 'focus' || st.modeKey === 'custom') {
        Utils.showToast(`Session saved ✓ +${mins} min (${linked.subject})`);
      } else {
        Utils.showToast('Break complete! Ready to focus.');
      }

      if (global.location.hash === '#timer') {
        renderTimer(container);
      }
      if (res && res.unlockedBadge) {
        Components.celebrateUnlock(res.unlockedBadge);
      }
    }

    if (state.running && computeRemaining(state) === 0) {
      completeSession(state);
      return;
    }

    const sessions = Store.getSessions();
    const todayMins = Utils.getTodayStudyMinutes(student.id, sessions);
    const weekMins = Utils.getWeeklyStudyMinutes(student.id, sessions);
    const subjectBreakdown = Utils.getSubjectBreakdown(student.id, sessions).slice(0, 4);

    container.innerHTML = `
      <div class="stack" style="align-items:center">
        <div style="width:100%">
          <h1 class="page-title">Deep Focus Timer</h1>
          <p class="muted text-sm">Works at the library or at home — link tasks &amp; ambient focus audio.</p>
        </div>

        <!-- Task-Linked Picker -->
        <div class="card" style="width:100%">
          <label for="timer-task-select" class="text-xs muted" style="display:block;margin-bottom:6px">Focusing on (Pomodoro-linked task)</label>
          <select id="timer-task-select" class="input">
            ${goals.map(
              (g) => `<option value="${g.id}" ${g.id === selectedTaskId ? 'selected' : ''}>${Utils.escapeHtml(g.subject || 'General')} — ${Utils.escapeHtml(g.text)}${g.done ? ' ✓' : ''}</option>`
            ).join('')}
            <option value="__general" ${selectedTaskId === '__general' ? 'selected' : ''}>Deep Focus — General Study</option>
          </select>
        </div>

        <!-- Mode Presets -->
        <div class="segmented" role="tablist" aria-label="Timer modes">
          ${CONFIG.TIMER_PRESETS.map(
            (p) => `
            <button type="button" class="seg-btn ${state.modeKey === p.key ? 'active' : ''}" data-preset="${p.key}" data-mins="${p.minutes}">
              ${p.label} (${p.minutes}m)
            </button>
          `
          ).join('')}
          <button type="button" class="seg-btn ${state.modeKey === 'custom' ? 'active' : ''}" id="custom-mode-btn">
            Custom
          </button>
        </div>

        <form id="custom-timer-form" class="inline-form ${state.modeKey === 'custom' ? '' : 'hidden'}" style="width:100%;max-width:300px">
          <input type="number" id="custom-mins-input" class="input" min="1" max="180" value="${Math.round(state.durationSec / 60)}" aria-label="Custom minutes" />
          <button type="submit" class="btn btn-primary btn-sm">Set Min</button>
        </form>

        <!-- Circular Progress Ring -->
        <div class="timer-ring-wrap">
          <svg width="240" height="240" viewBox="0 0 240 240" class="timer-svg">
            <circle cx="120" cy="120" r="${ringRadius}" class="ring-track" />
            <circle
              cx="120"
              cy="120"
              r="${ringRadius}"
              class="ring-progress"
              id="timer-ring-circle"
              stroke-dasharray="${circumference}"
              stroke-dashoffset="0"
            />
          </svg>
          <div class="timer-center">
            <span class="timer-digits" id="timer-digits">25:00</span>
            <span class="muted text-xs" id="timer-status-label">${state.running ? 'Stay focused…' : 'Ready when you are'}</span>
          </div>
        </div>

        <!-- Controls -->
        <div class="row gap-sm">
          <button type="button" class="btn btn-ghost" id="timer-reset-btn">Reset</button>
          <button type="button" class="btn btn-primary" id="timer-toggle-btn" style="min-width:130px">
            ${state.running ? 'Pause' : 'Start Focus'}
          </button>
          <button type="button" class="btn btn-ghost" id="timer-finish-demo" title="Log current cycle for demo">
            + Log Now
          </button>
        </div>

        <!-- Built-in Web Audio Ambient Soundscape -->
        <div class="card stack" style="width:100%">
          <div class="row-between">
            <div class="row gap-xs">
              ${Components.iconSvg('music', 17)}
              <h3 class="card-title">Focus Soundscape</h3>
            </div>
            <span class="badge ${Utils.AmbientAudio.currentKey !== 'off' ? 'badge-approved' : 'badge-pending'}">
              ${Utils.AmbientAudio.currentKey !== 'off' ? 'Playing' : 'Off'}
            </span>
          </div>
          <div class="pill-tabs">
            ${CONFIG.AMBIENT_SOUNDS.map(
              (s) => `
              <button type="button" class="pill-tab ${soundPref === s.key ? 'active' : ''}" data-ambient="${s.key}">
                ${Utils.escapeHtml(s.label)}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <!-- Stats Footer -->
        <div class="grid-3" style="width:100%">
          <div class="card stat-mini">
            <span class="muted text-xs">Today</span>
            <strong>${Utils.formatDuration(todayMins)}</strong>
          </div>
          <div class="card stat-mini">
            <span class="muted text-xs">This Week</span>
            <strong>${Utils.formatDuration(weekMins)}</strong>
          </div>
          <div class="card stat-mini">
            <span class="muted text-xs">Streak</span>
            <strong style="color:var(--amber)">🔥 ${student.streak}d</strong>
          </div>
        </div>

        <!-- Minutes by Subject -->
        <div class="card stack" style="width:100%">
          <h3 class="card-title">Minutes by Subject</h3>
          ${
            subjectBreakdown.length
              ? `<div class="subject-pills">
                  ${subjectBreakdown
                    .map(
                      (s) => `
                    <span class="pill" style="background:var(--primary-soft);color:var(--primary)">
                      ${Utils.escapeHtml(s.subject)} · ${Utils.formatDuration(s.minutes)}
                    </span>
                  `
                    )
                    .join('')}
                </div>`
              : '<p class="muted text-xs">Complete a focus session to see subject breakdown.</p>'
          }
        </div>
      </div>
    `;

    const digitsEl = container.querySelector('#timer-digits');
    const statusEl = container.querySelector('#timer-status-label');
    const ringEl = container.querySelector('#timer-ring-circle');
    const toggleBtn = container.querySelector('#timer-toggle-btn');

    function paintTick() {
      const rem = computeRemaining(state);
      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      digitsEl.textContent = `${mm}:${ss}`;
      const fraction = state.durationSec > 0 ? rem / state.durationSec : 0;
      ringEl.style.strokeDashoffset = String(circumference * (1 - fraction));
      statusEl.textContent = state.running ? 'Stay focused…' : 'Ready when you are';
      toggleBtn.textContent = state.running ? 'Pause' : 'Start';

      if (state.running && rem <= 0) {
        stopTicker();
        completeSession(state);
      }
    }

    paintTick();
    if (state.running) {
      tickHandle = global.setInterval(paintTick, 500);
    }

    container.querySelector('#timer-task-select').addEventListener('change', (e) => {
      selectedTaskId = e.target.value;
    });

    container.querySelectorAll('[data-ambient]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.ambient;
        Store.setAmbientSound(key);
        Utils.AmbientAudio.play(key);
        Utils.showToast(key === 'off' ? 'Soundscape muted' : `Playing ${btn.textContent.trim()}`);
        renderTimer(container);
      });
    });

    container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopTicker();
        const mins = Number(btn.dataset.mins);
        state = {
          modeKey: btn.dataset.preset,
          durationSec: mins * 60,
          remainingSec: mins * 60,
          running: false,
          startedAt: null,
        };
        Store.saveTimerState(state);
        renderTimer(container);
      });
    });

    container.querySelector('#custom-mode-btn').addEventListener('click', () => {
      container.querySelector('#custom-timer-form').classList.remove('hidden');
      container.querySelector('#custom-mins-input').focus();
    });

    container.querySelector('#custom-timer-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const mins = Math.max(1, Math.min(180, Number(container.querySelector('#custom-mins-input').value) || 25));
      stopTicker();
      state = {
        modeKey: 'custom',
        durationSec: mins * 60,
        remainingSec: mins * 60,
        running: false,
        startedAt: null,
      };
      Store.saveTimerState(state);
      renderTimer(container);
    });

    toggleBtn.addEventListener('click', () => {
      if (state.running) {
        const rem = computeRemaining(state);
        state = { ...state, remainingSec: rem, running: false, startedAt: null };
        Store.saveTimerState(state);
        Utils.AmbientAudio.stop();
        stopTicker();
        paintTick();
      } else {
        state = { ...state, running: true, startedAt: Date.now() };
        Store.saveTimerState(state);
        if (soundPref !== 'off') Utils.AmbientAudio.play(soundPref);
        paintTick();
        tickHandle = global.setInterval(paintTick, 500);
      }
    });

    container.querySelector('#timer-reset-btn').addEventListener('click', () => {
      stopTicker();
      Utils.AmbientAudio.stop();
      state = {
        ...state,
        remainingSec: state.durationSec,
        running: false,
        startedAt: null,
      };
      Store.saveTimerState(state);
      paintTick();
    });

    container.querySelector('#timer-finish-demo').addEventListener('click', () => {
      stopTicker();
      completeSession({
        ...state,
        modeKey: 'focus',
        startedAt: Date.now() - state.durationSec * 1000,
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderTimer = renderTimer;
  StudyPass.Features.stopTimerTicker = stopTicker;
})(window);
