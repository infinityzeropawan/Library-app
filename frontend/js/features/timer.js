(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let tickHandle = null;
  let selectedTaskId = '';
  let activeTab = 'timer'; // 'timer' | 'reports' | 'history'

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
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in to use the Study Productivity Centre.', 'timer');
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
      sessionKey: null,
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
        idempotencyKey: st.sessionKey || `ses_key_${startedIso}`,
      });

      const resetState = {
        modeKey: st.modeKey,
        durationSec: st.durationSec,
        remainingSec: st.durationSec,
        running: false,
        startedAt: null,
        sessionKey: null,
      };
      Store.saveTimerState(resetState);
      Utils.AmbientAudio.stop();

      if (res && res.duplicate) {
        Utils.showToast('Session already recorded (duplicate XP prevented)', 'warning');
      } else if (st.modeKey === 'focus' || st.modeKey === 'custom') {
        Utils.showToast(`Session saved ✓ +${mins} min & +${res.xpEarned || 0} XP`);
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
    const mySessions = sessions.filter((s) => s.studentId === student.id);
    const focusSessions = mySessions.filter((s) => s.type === 'focus');
    const todayMins = Utils.getTodayStudyMinutes(student.id, sessions);
    const weekMins = Utils.getWeeklyStudyMinutes(student.id, sessions);
    const weeklyTarget = Store.getWeeklyTargetMinutes(student.id);
    const weeklyPct = Math.min(100, Math.round((weekMins / weeklyTarget) * 100));
    const subjectBreakdown = Utils.getSubjectBreakdown(student.id, sessions);
    const weekChart = Utils.getLast7DaysStudy(student.id, sessions);
    const calDays = Utils.getStudyCalendarDays(student.id, sessions, 28);
    const avgSessionMins = focusSessions.length
      ? Math.round(focusSessions.reduce((sum, s) => sum + (s.minutes || 0), 0) / focusSessions.length)
      : 0;
    const examDays = Utils.daysLeft(student.examDate);

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Study Productivity Centre</h1>
            <p class="muted text-sm">Pomodoro timer, weekly targets, calendar &amp; session analytics.</p>
          </div>
          ${examDays !== null ? `<span class="pill pill-amber">⏳ ${examDays}d to exam</span>` : ''}
        </div>

        <div class="segmented" role="tablist">
          <button type="button" class="seg-btn ${activeTab === 'timer' ? 'active' : ''}" data-prod-tab="timer">Focus Timer</button>
          <button type="button" class="seg-btn ${activeTab === 'reports' ? 'active' : ''}" data-prod-tab="reports">Reports &amp; Calendar</button>
          <button type="button" class="seg-btn ${activeTab === 'history' ? 'active' : ''}" data-prod-tab="history">History (${mySessions.length})</button>
        </div>

        ${
          activeTab === 'timer'
            ? `
            <div class="desk-grid-2">
              <div class="card stack" style="align-items:center">
                <div class="field" style="width:100%">
                  <label for="timer-task-select">Focusing on (Goal / Subject)</label>
                  <select id="timer-task-select" class="input">
                    ${goals.map(
                      (g) => `<option value="${g.id}" ${g.id === selectedTaskId ? 'selected' : ''}>${Utils.escapeHtml(g.subject || 'General')} — ${Utils.escapeHtml(g.text)}${g.done ? ' ✓' : ''}</option>`
                    ).join('')}
                    <option value="__general" ${selectedTaskId === '__general' ? 'selected' : ''}>Deep Focus — General Study</option>
                  </select>
                </div>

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

                <div class="row gap-sm">
                  <button type="button" class="btn btn-ghost" id="timer-reset-btn">Reset</button>
                  <button type="button" class="btn btn-primary" id="timer-toggle-btn" style="min-width:134px">
                    ${state.running ? 'Pause' : 'Start Focus'}
                  </button>
                  <button type="button" class="btn btn-ghost" id="timer-finish-demo" title="Complete &amp; log focus session">
                    + Log Now
                  </button>
                </div>
              </div>

              <div class="stack">
                <!-- Focus Soundscapes -->
                <div class="card stack">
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

                <!-- Weekly Target Progress -->
                <div class="card stack">
                  <div class="row-between">
                    <div>
                      <h3 class="card-title">Weekly Target</h3>
                      <p class="muted text-xs">${Utils.formatDuration(weekMins)} of ${Utils.formatDuration(weeklyTarget)}</p>
                    </div>
                    ${Components.kpiRingSvg(weeklyPct, weeklyPct >= 100 ? 'success' : 'primary')}
                  </div>
                  <form id="weekly-target-form" class="inline-form">
                    <input type="number" id="weekly-target-hours" class="input" min="2" max="100" value="${Math.round(weeklyTarget / 60)}" aria-label="Weekly target hours" />
                    <button type="submit" class="btn btn-ghost btn-sm">Set Hrs/Wk</button>
                  </form>
                </div>

                <!-- Summary KPIs -->
                <div class="grid-3">
                  <div class="card stat-mini">
                    <span class="muted text-xs">Today</span>
                    <strong>${Utils.formatDuration(todayMins)}</strong>
                  </div>
                  <div class="card stat-mini">
                    <span class="muted text-xs">Avg Cycle</span>
                    <strong>${avgSessionMins}m</strong>
                  </div>
                  <div class="card stat-mini">
                    <span class="muted text-xs">Streak</span>
                    <strong style="color:var(--amber)">🔥 ${student.streak}d</strong>
                  </div>
                </div>

                <!-- Subject Tracking -->
                <div class="card stack">
                  <h3 class="card-title">Subject Breakdown</h3>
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
            </div>
          `
            : activeTab === 'reports'
            ? `
            <div class="desk-grid-2">
              <div class="card stack">
                <div class="row-between">
                  <div>
                    <h3 class="card-title">28-Day Study Calendar</h3>
                    <p class="muted text-xs">Darker purple = more study hours logged</p>
                  </div>
                  <span class="badge badge-you">${calDays.filter((d) => d.mins > 0).length}/28 active</span>
                </div>
                <div class="calendar-grid">
                  ${calDays
                    .map(
                      (d) => `
                    <div class="cal-day lvl-${d.level} ${d.isToday ? 'is-today' : ''}" title="${Utils.escapeHtml(d.label)}: ${Utils.formatDuration(d.mins)}">
                      <span>${d.dateNum}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>

              <div class="stack">
                <div class="card stack">
                  <h3 class="card-title">Daily &amp; Weekly Report</h3>
                  <div class="grid-2">
                    ${Components.renderBentoKpi({
                      icon: 'clock',
                      tone: 'indigo',
                      badge: 'Today',
                      value: Utils.formatDuration(todayMins),
                      label: 'Today Focus',
                      sub: `${focusSessions.filter((s) => Utils.isSameLocalDay(s.endedAt || s.startedAt)).length} sessions`,
                    })}
                    ${Components.renderBentoKpi({
                      icon: 'trophy',
                      tone: 'green',
                      badge: `${weeklyPct}%`,
                      badgeClass: 'badge-approved',
                      value: Utils.formatDuration(weekMins),
                      label: 'Weekly Total',
                      sub: `Top: ${subjectBreakdown[0] ? subjectBreakdown[0].subject : '—'}`,
                    })}
                  </div>
                </div>

                <div class="card stack">
                  <h3 class="card-title">7-Day Hours Trend</h3>
                  ${Components.renderBarChart(weekChart)}
                </div>
              </div>
            </div>
          `
            : `
            <div class="card stack">
              <div class="row-between">
                <h3 class="card-title">Study Session History</h3>
                <span class="muted text-xs">${mySessions.length} logged</span>
              </div>
              ${
                mySessions.length
                  ? `<div class="list-divide">
                      ${mySessions
                        .slice(0, 30)
                        .map(
                          (s) => `
                        <div class="history-row">
                          <div>
                            <div class="row gap-xs">
                              <span class="badge ${s.type === 'focus' ? 'badge-you' : 'badge-approved'}">${Utils.escapeHtml(s.subject || s.type)}</span>
                              <strong>${Utils.formatDuration(s.minutes)}</strong>
                            </div>
                            <p class="muted text-xs mt-xs">${Utils.escapeHtml(s.taskTitle || 'Focus Session')} · ${Utils.formatDateTime(s.endedAt || s.startedAt)}</p>
                          </div>
                          ${s.xpEarned ? `<span class="badge badge-approved">+${s.xpEarned} XP</span>` : ''}
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
                  : Components.emptyState('No Study Sessions Yet', 'Start a Pomodoro session to build your study history.', 'timer')
              }
            </div>
          `
        }
      </div>
    `;

    container.querySelectorAll('[data-prod-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.prodTab;
        renderTimer(container);
      });
    });

    if (activeTab !== 'timer') return;

    const digitsEl = container.querySelector('#timer-digits');
    const statusEl = container.querySelector('#timer-status-label');
    const ringEl = container.querySelector('#timer-ring-circle');
    const toggleBtn = container.querySelector('#timer-toggle-btn');

    function paintTick() {
      const rem = computeRemaining(state);
      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      if (digitsEl) digitsEl.textContent = `${mm}:${ss}`;
      const fraction = state.durationSec > 0 ? rem / state.durationSec : 0;
      if (ringEl) ringEl.style.strokeDashoffset = String(circumference * (1 - fraction));
      if (statusEl) statusEl.textContent = state.running ? 'Stay focused…' : 'Ready when you are';
      if (toggleBtn) toggleBtn.textContent = state.running ? 'Pause' : 'Start Focus';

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

    container.querySelector('#weekly-target-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const hrs = Number(container.querySelector('#weekly-target-hours').value) || 28;
      Store.setWeeklyTargetMinutes(student.id, hrs * 60);
      Utils.showToast(`Weekly target set to ${hrs}h ✓`);
      renderTimer(container);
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
          sessionKey: null,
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
        sessionKey: null,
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
        state = {
          ...state,
          running: true,
          startedAt: Date.now(),
          sessionKey: state.sessionKey || `ses_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        };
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
        sessionKey: null,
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
        sessionKey: `demo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderTimer = renderTimer;
  StudyPass.Features.stopTimerTicker = stopTicker;
})(window);
