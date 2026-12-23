(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let quizTimer = null;
  let quizSession = null;
  let activeTab = 'play'; // 'play' | 'analytics' | 'history'
  let examFilter = 'All Exams';

  function stopQuizTimer() {
    if (quizTimer) {
      global.clearInterval(quizTimer);
      quizTimer = null;
    }
  }

  function getAllQuestionsFlat() {
    const { QUESTIONS } = StudyPass;
    return Object.keys(QUESTIONS).flatMap((subject) =>
      QUESTIONS[subject].map((q) => ({ ...q, subject }))
    );
  }

  function saveQuestionToVault(studentId, q) {
    const { Store } = StudyPass;
    const existing = Store.getVault(studentId).find((v) => v.question === q.prompt || v.title === q.prompt);
    if (existing) {
      if (!existing.isDifficult) Store.toggleVaultDifficult(existing.id);
      return false;
    }
    const correctAns = q.options[q.answer];
    Store.addVaultNote(studentId, {
      subject: q.subject || q.examCategory || 'General',
      category: 'Difficult Question',
      tags: [q.examCategory || 'Exam', q.topic || 'Practice'],
      title: `${q.topic || q.subject}: ${q.prompt.slice(0, 56)}${q.prompt.length > 56 ? '…' : ''}`,
      question: q.prompt,
      note: `Correct Answer: ${correctAns}. ${q.explanation || ''}`.trim(),
      reviewTag: 'Revise in 1d',
      isDifficult: true,
      reminderOn: true,
    });
    return true;
  }

  function renderQuiz(container) {
    stopQuizTimer();
    const { Store, Utils, Components, CONFIG, QUESTIONS, MOCK_EXAMS } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in first to access Quiz & Mock Test Centre.', 'bolt');
      return;
    }

    const allQuestions = getAllQuestionsFlat();

    if (!quizSession) {
      const results = Store.getQuizResults().filter((r) => r.studentId === student.id);
      const mockTests = Store.getMockTests(student.id);
      const dailyDone = Store.hasCompletedDailyQuizToday(student.id);

      const avgAccuracy = results.length
        ? Math.round(
            results.reduce((sum, r) => sum + (r.accuracy ?? Math.round((r.score / Math.max(1, r.total)) * 100)), 0) /
              results.length
          )
        : 0;
      const avgSpeed = results.length
        ? Math.round(results.reduce((sum, r) => sum + (r.avgSpeedSec || 9), 0) / results.length)
        : 0;

      // Aggregate weak topics across past quizzes
      const weakFreq = {};
      results.forEach((r) => {
        (r.weakTopics || []).forEach((t) => {
          weakFreq[t] = (weakFreq[t] || 0) + 1;
        });
      });
      const weakTopicsRanked = Object.entries(weakFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      const examCategories = ['All Exams', 'GATE CS', 'SSC CGL', 'UPSC Prelims', 'Coding & Aptitude'];
      const subjects = Object.keys(QUESTIONS);
      const filteredMocks = (MOCK_EXAMS || []).filter(
        (m) => examFilter === 'All Exams' || m.examCategory === examFilter || m.examCategory === 'All Exams'
      );

      const chartData = results
        .slice(0, 7)
        .reverse()
        .map((r, i) => ({
          label: r.category.slice(0, 6) || `T${i + 1}`,
          value: r.accuracy ?? Math.round((r.score / Math.max(1, r.total)) * 100),
          hint: `${r.category}: ${r.score}/${r.total}`,
        }));

      container.innerHTML = `
        <div class="stack">
          <div class="row-between">
            <div>
              <h1 class="page-title">Quiz &amp; Mock Test Centre</h1>
              <p class="muted text-sm">Daily sprints, exam prep (GATE/SSC/UPSC) &amp; weak-topic analytics.</p>
            </div>
            <div class="row gap-xs">
              <button type="button" class="btn btn-ghost btn-sm" data-nav="#vault">Revision Vault</button>
              <button type="button" class="btn btn-ghost btn-sm" data-nav="#leaderboard">XP Ranks</button>
            </div>
          </div>

          <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))">
            <div class="card kpi-card">
              <span class="muted text-xs">Quiz &amp; Mock XP</span>
              <h2 class="mt-xs" style="color:var(--primary)">${student.quizXP || 0} XP</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">Avg Accuracy</span>
              <h2 class="mt-xs" style="color:${avgAccuracy >= 70 ? 'var(--success)' : 'var(--amber)'}">${avgAccuracy}%</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">Avg Speed</span>
              <h2 class="mt-xs">${avgSpeed ? `${avgSpeed}s/Q` : '—'}</h2>
            </div>
            <div class="card kpi-card">
              <span class="muted text-xs">Weak Focus</span>
              <strong class="mt-xs text-sm" style="display:block">${weakTopicsRanked[0] ? Utils.escapeHtml(weakTopicsRanked[0][0]) : 'All Clear ✓'}</strong>
            </div>
          </div>

          <div class="seg-control">
            <button type="button" class="seg-btn ${activeTab === 'play' ? 'active' : ''}" data-quiz-tab="play">Tests &amp; Mocks</button>
            <button type="button" class="seg-btn ${activeTab === 'analytics' ? 'active' : ''}" data-quiz-tab="analytics">Analytics (${results.length})</button>
            <button type="button" class="seg-btn ${activeTab === 'history' ? 'active' : ''}" data-quiz-tab="history">History (${results.length})</button>
          </div>

          ${
            activeTab === 'play'
              ? `
            <div class="card hero-card stack">
              <div class="row-between" style="flex-wrap:wrap;gap:8px">
                <div>
                  <span class="pill" style="background:rgba(255,255,255,0.16);color:#fff">${dailyDone ? 'Completed Today · Practice Mode' : 'Daily Challenge Ready · +XP'}</span>
                  <h2 class="mt-xs" style="color:#fff">Daily 5-Question Power Quiz</h2>
                  <p class="text-sm" style="opacity:0.88">Mixed topics · 15s/Q · First daily completion awards full XP.</p>
                </div>
                <button type="button" class="btn" id="start-daily-quiz-btn" style="background:#fff;color:var(--primary);font-weight:700">
                  ${dailyDone ? 'Practice Daily Quiz' : 'Start Daily Quiz ⚡'}
                </button>
              </div>
            </div>

            <div class="pill-scroll">
              ${examCategories
                .map(
                  (ec) =>
                    `<button type="button" class="chip ${examFilter === ec ? 'active' : ''}" data-exam-filter="${ec}">${ec}</button>`
                )
                .join('')}
            </div>

            <div class="card stack">
              <div class="row-between">
                <h3 class="card-title">Subject &amp; Topic Sprints</h3>
                <span class="muted text-xs">Instant solutions + explanations</span>
              </div>
              <div class="grid-2">
                ${subjects
                  .map((cat) => {
                    const pool = QUESTIONS[cat].filter((q) => examFilter === 'All Exams' || q.examCategory === examFilter);
                    const count = pool.length || QUESTIONS[cat].length;
                    const labelSuffix = examFilter !== 'All Exams' && pool.length ? ` (${examFilter})` : '';
                    return `
                      <button type="button" class="card quiz-cat-card" data-start-quiz="${Utils.escapeHtml(cat)}">
                        <span class="quick-icon tone-indigo">${Components.iconSvg('bolt', 18)}</span>
                        <strong class="mt-xs">${Utils.escapeHtml(cat)}${Utils.escapeHtml(labelSuffix)}</strong>
                        <span class="muted text-xs">${count} Questions · +${count * CONFIG.QUIZ_XP_PER_CORRECT} XP max</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="card stack">
              <div class="row-between">
                <h3 class="card-title">Timed Mock Examinations</h3>
                <span class="badge badge-you">Full Paper Clock</span>
              </div>
              <div class="grid-2">
                ${filteredMocks
                  .map(
                    (mock) => `
                  <div class="vault-card stack" style="gap:8px">
                    <div class="row-between">
                      <span class="pill pill-amber">${Utils.escapeHtml(mock.examCategory)}</span>
                      <span class="muted text-xs">${mock.durationMinutes} min · ${mock.questionCount} Qs</span>
                    </div>
                    <strong>${Utils.escapeHtml(mock.title)}</strong>
                    <p class="muted text-xs">${Utils.escapeHtml(mock.description)}</p>
                    <button type="button" class="btn btn-primary btn-sm" data-start-mock="${mock.id}">Launch Timed Mock</button>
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
            activeTab === 'analytics'
              ? `
            <div class="desk-grid-2">
              <div class="card stack">
                <div class="row-between">
                  <h3 class="card-title">Accuracy Trend (%)</h3>
                  <span class="muted text-xs">Recent ${chartData.length} attempts</span>
                </div>
                ${
                  chartData.length
                    ? Components.renderBarChart(chartData)
                    : '<p class="muted text-sm">Complete a quiz or mock exam to visualize accuracy trends.</p>'
                }
              </div>

              <div class="card stack">
                <h3 class="card-title">Weak-Topic Radar</h3>
                ${
                  weakTopicsRanked.length
                    ? `<div class="stack" style="gap:8px">
                        ${weakTopicsRanked
                          .map(
                            ([topic, count]) => `
                          <div class="history-row">
                            <div>
                              <strong>${Utils.escapeHtml(topic)}</strong>
                              <p class="muted text-xs">Flagged across ${count} test${count > 1 ? 's' : ''}</p>
                            </div>
                            <button type="button" class="btn btn-ghost btn-sm" data-nav="#vault">Revise in Vault</button>
                          </div>
                        `
                          )
                          .join('')}
                      </div>`
                    : Components.emptyState('No Weak Topics Flagged', 'Keep solving daily sprints and mock exams to track accuracy.', 'shield')
                }
              </div>
            </div>

            <div class="card stack">
              <div class="row-between">
                <h3 class="card-title">Competitive Exam Mock Log</h3>
                <span class="muted text-xs">${mockTests.length} recorded scores</span>
              </div>
              ${
                mockTests.length
                  ? mockTests
                      .slice()
                      .reverse()
                      .map((m) => {
                        const pct = Math.round((m.score / Math.max(1, m.maxScore)) * 100);
                        return `
                          <div class="history-row">
                            <div>
                              <strong>${Utils.escapeHtml(m.title)}</strong>
                              <p class="muted text-xs">${Utils.escapeHtml(m.date)}</p>
                            </div>
                            <span class="pill ${pct >= 70 ? 'pill-green' : 'pill-amber'}">${m.score}/${m.maxScore} (${pct}%)</span>
                          </div>
                        `;
                      })
                      .join('')
                  : '<p class="muted text-sm">Log full exam scores here or complete a timed mock above.</p>'
              }
            </div>
          `
              : ''
          }

          ${
            activeTab === 'history'
              ? `
            <div class="card stack">
              <h3 class="card-title">Previous Test History</h3>
              ${
                results.length
                  ? results
                      .map(
                        (r) => `
                    <div class="history-row">
                      <div>
                        <strong>${Utils.escapeHtml(r.category)}</strong>
                        <p class="muted text-xs">${Utils.escapeHtml(r.examCategory || 'General')} · ${r.avgSpeedSec || 10}s/Q · ${Utils.formatDateTime(r.completedAt)}</p>
                      </div>
                      <div style="text-align:right">
                        <strong>${r.score}/${r.total} (${r.accuracy ?? Math.round((r.score / r.total) * 100)}%)</strong>
                        <p class="text-xs" style="color:${r.xp > 0 ? 'var(--success)' : 'var(--text-muted)'}">${r.xp > 0 ? `+${r.xp} XP` : 'Practice Mode'}</p>
                      </div>
                    </div>
                  `
                      )
                      .join('')
                  : Components.emptyState('No Tests Yet', 'Pick a daily sprint or timed mock to start your history.', 'bolt')
              }
            </div>
          `
              : ''
          }
        </div>
      `;

      container.querySelectorAll('[data-quiz-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.quizTab;
          renderQuiz(container);
        });
      });

      container.querySelectorAll('[data-exam-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          examFilter = btn.dataset.examFilter;
          renderQuiz(container);
        });
      });

      container.querySelector('#start-daily-quiz-btn')?.addEventListener('click', () => {
        const picked = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, 5);
        quizSession = {
          mode: 'daily',
          category: 'Daily Challenge',
          examCategory: 'Mixed Daily',
          questions: picked,
          answers: Array(picked.length).fill(null),
          marked: {},
          index: 0,
          timeLeft: CONFIG.QUIZ_SECONDS_PER_QUESTION,
          answered: false,
          soundOn: false,
          startedAt: Date.now(),
          finished: false,
          savedResult: null,
        };
        renderQuiz(container);
      });

      container.querySelectorAll('[data-start-quiz]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.startQuiz;
          const pool = QUESTIONS[cat].filter((q) => examFilter === 'All Exams' || q.examCategory === examFilter);
          const qs = (pool.length ? pool : QUESTIONS[cat]).map((q) => ({ ...q, subject: cat }));
          quizSession = {
            mode: 'topic',
            category: cat,
            examCategory: examFilter,
            questions: qs,
            answers: Array(qs.length).fill(null),
            marked: {},
            index: 0,
            timeLeft: CONFIG.QUIZ_SECONDS_PER_QUESTION,
            answered: false,
            soundOn: false,
            startedAt: Date.now(),
            finished: false,
            savedResult: null,
          };
          renderQuiz(container);
        });
      });

      container.querySelectorAll('[data-start-mock]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mock = (MOCK_EXAMS || []).find((m) => m.id === btn.dataset.startMock);
          if (!mock) return;
          const pool = allQuestions.filter(
            (q) => mock.examCategory === 'All Exams' || q.examCategory === mock.examCategory
          );
          const extra = allQuestions.filter((q) => !pool.includes(q));
          const combined = [...pool, ...extra].slice(0, mock.questionCount);
          quizSession = {
            mode: 'mock',
            category: mock.title,
            examCategory: mock.examCategory,
            questions: combined,
            answers: Array(combined.length).fill(null),
            marked: {},
            index: 0,
            examTimeLeft: mock.durationMinutes * 60,
            examDuration: mock.durationMinutes * 60,
            soundOn: false,
            startedAt: Date.now(),
            finished: false,
            savedResult: null,
          };
          renderQuiz(container);
        });
      });
      return;
    }

    // Helper to finish quiz or mock exam once
    function finalizeSession() {
      stopQuizTimer();
      quizSession.finished = true;
      const total = quizSession.questions.length;
      let score = 0;
      const weakSet = new Set();
      quizSession.questions.forEach((item, idx) => {
        if (quizSession.answers[idx] === item.answer) {
          score += 1;
        } else if (item.topic || item.subject) {
          weakSet.add(item.topic || item.subject);
        }
      });
      const elapsedSec = Math.max(1, Math.round((Date.now() - quizSession.startedAt) / 1000));
      const xp = score * CONFIG.QUIZ_XP_PER_CORRECT + (quizSession.mode === 'mock' ? 25 : 0);
      const res = Store.saveQuizResult({
        studentId: student.id,
        category: quizSession.category,
        examCategory: quizSession.examCategory,
        mode: quizSession.mode,
        score,
        total,
        xp,
        elapsedSec,
        weakTopics: Array.from(weakSet),
      });
      if (quizSession.mode === 'mock') {
        Store.addMockTest(student.id, {
          title: quizSession.category,
          score,
          maxScore: total,
        });
      }
      quizSession.savedResult = {
        score,
        total,
        elapsedSec,
        accuracy: Math.round((score / Math.max(1, total)) * 100),
        avgSpeedSec: Math.max(1, Math.round(elapsedSec / Math.max(1, total))),
        weakTopics: Array.from(weakSet),
        grantedXp: res.grantedXp,
        alreadyDaily: res.alreadyDaily,
      };
      Utils.showToast(
        res.alreadyDaily
          ? 'Daily practice complete (XP already claimed today)'
          : `Test complete! +${res.grantedXp} XP`
      );
      renderQuiz(container);
      if (res && res.unlockedBadge) {
        Components.celebrateUnlock(res.unlockedBadge);
      }
    }

    if (quizSession.finished) {
      const summary = quizSession.savedResult;
      const wrongQs = quizSession.questions.filter((q, idx) => quizSession.answers[idx] !== q.answer);

      container.innerHTML = `
        <div class="stack">
          <div class="card stack" style="text-align:center;align-items:center">
            <div class="check-hero" style="background:var(--primary)">${Components.iconSvg('trophy', 34)}</div>
            <h1 class="page-title">${summary.score}/${summary.total} Correct (${summary.accuracy}%)</h1>
            <p class="muted text-sm">${Utils.escapeHtml(quizSession.category)} · ${summary.elapsedSec}s total (${summary.avgSpeedSec}s/question)</p>
            <span class="pill ${summary.alreadyDaily ? 'pill-indigo' : 'pill-amber'}">
              ${summary.alreadyDaily ? 'Daily XP Already Claimed Today' : `+${summary.grantedXp} XP Added to Profile`}
            </span>
            ${
              summary.weakTopics.length
                ? `<div class="row gap-xs mt-xs" style="flex-wrap:wrap;justify-content:center">
                    <span class="text-xs muted">Needs review:</span>
                    ${summary.weakTopics.map((w) => `<span class="pill pill-amber">${Utils.escapeHtml(w)}</span>`).join('')}
                  </div>`
                : '<p class="text-xs" style="color:var(--success)">Zero weak topics flagged in this attempt ✓</p>'
            }
            <div class="row gap-sm mt-sm" style="flex-wrap:wrap;justify-content:center">
              ${
                wrongQs.length
                  ? `<button type="button" class="btn btn-secondary btn-sm" id="quiz-save-wrong-vault">Save ${wrongQs.length} Wrong to Vault</button>`
                  : ''
              }
              <button type="button" class="btn btn-primary" id="quiz-play-again">Back to Quiz Hub</button>
              <button type="button" class="btn btn-ghost" data-nav="#vault">Open Revision Vault</button>
            </div>
          </div>

          <div class="card stack">
            <h3 class="card-title">Solution &amp; Explanation Review</h3>
            ${quizSession.questions
              .map((q, idx) => {
                const chosen = quizSession.answers[idx];
                const correct = chosen === q.answer;
                return `
                  <div class="vault-card stack" style="gap:6px">
                    <div class="row-between">
                      <span class="pill ${correct ? 'pill-green' : 'pill-amber'}">Q${idx + 1} · ${correct ? 'Correct' : chosen === null || chosen === -1 ? 'Skipped' : 'Incorrect'}</span>
                      <button type="button" class="btn btn-ghost btn-sm" data-save-q-vault="${idx}">+ Vault</button>
                    </div>
                    <strong>${Utils.escapeHtml(q.prompt)}</strong>
                    <p class="text-xs" style="color:var(--success)">Answer: ${Utils.escapeHtml(q.options[q.answer])}</p>
                    ${q.explanation ? `<p class="muted text-xs">${Utils.escapeHtml(q.explanation)}</p>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;

      container.querySelector('#quiz-play-again').addEventListener('click', () => {
        quizSession = null;
        renderQuiz(container);
      });

      container.querySelector('#quiz-save-wrong-vault')?.addEventListener('click', () => {
        let added = 0;
        wrongQs.forEach((wq) => {
          if (saveQuestionToVault(student.id, wq)) added += 1;
        });
        Utils.showToast(added ? `Saved ${added} difficult question(s) to Vault ✓` : 'Already saved in your Difficult Vault');
      });

      container.querySelectorAll('[data-save-q-vault]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = quizSession.questions[Number(btn.dataset.saveQVault)];
          const added = saveQuestionToVault(student.id, q);
          Utils.showToast(added ? 'Saved to Difficult Vault ✓' : 'Marked difficult in your Vault');
        });
      });
      return;
    }

    const q = quizSession.questions[quizSession.index];
    const total = quizSession.questions.length;
    const isMock = quizSession.mode === 'mock';
    const currentChoice = quizSession.answers[quizSession.index];

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <button type="button" class="btn btn-ghost btn-sm" id="quiz-exit-btn">Exit</button>
          <span class="muted text-sm">${Utils.escapeHtml(quizSession.category)} · Q${quizSession.index + 1}/${total}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="quiz-sound-btn">
            Sound: ${quizSession.soundOn ? 'On' : 'Off'}
          </button>
        </div>

        <div class="card stack">
          <div class="row-between">
            <span class="badge badge-you">${Utils.escapeHtml(q.examCategory || quizSession.examCategory)} · ${Utils.escapeHtml(q.topic || q.subject || 'Core')}</span>
            <strong id="quiz-countdown" style="color:${(isMock ? quizSession.examTimeLeft : quizSession.timeLeft) <= 10 ? 'var(--danger)' : 'var(--primary)'}">
              ${isMock ? Utils.formatClock(quizSession.examTimeLeft) : `${quizSession.timeLeft}s`}
            </strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="quiz-time-bar" style="width:${
              isMock
                ? (quizSession.examTimeLeft / quizSession.examDuration) * 100
                : (quizSession.timeLeft / CONFIG.QUIZ_SECONDS_PER_QUESTION) * 100
            }%"></div>
          </div>

          <h2 class="mt-xs">${Utils.escapeHtml(q.prompt)}</h2>

          <div class="stack" style="gap:10px">
            ${q.options
              .map((opt, idx) => {
                let cls = 'quiz-option';
                if (!isMock && quizSession.answered) {
                  if (idx === q.answer) cls += ' is-correct';
                  else if (idx === currentChoice) cls += ' is-wrong';
                } else if (isMock && idx === currentChoice) {
                  cls += ' is-correct';
                }
                return `<button type="button" class="${cls}" data-quiz-opt="${idx}" ${!isMock && quizSession.answered ? 'disabled' : ''}>${Utils.escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>

          ${
            !isMock && quizSession.answered && q.explanation
              ? `<div class="vault-card">
                  <strong class="text-xs" style="color:var(--primary)">Explanation</strong>
                  <p class="muted text-xs mt-xs">${Utils.escapeHtml(q.explanation)}</p>
                  <button type="button" class="btn btn-ghost btn-sm mt-xs" id="quiz-save-single-vault">+ Save to Difficult Vault</button>
                </div>`
              : ''
          }

          ${
            isMock
              ? `
            <div class="row-between mt-sm" style="flex-wrap:wrap;gap:8px">
              <div class="row gap-xs">
                <button type="button" class="btn btn-ghost btn-sm" id="mock-prev-btn" ${quizSession.index === 0 ? 'disabled' : ''}>← Prev</button>
                <button type="button" class="btn btn-ghost btn-sm" id="mock-mark-btn">${quizSession.marked[quizSession.index] ? '★ Marked' : '☆ Mark Review'}</button>
                <button type="button" class="btn btn-ghost btn-sm" id="mock-next-btn" ${quizSession.index === total - 1 ? 'disabled' : ''}>Next →</button>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="mock-submit-btn">Submit Mock Exam</button>
            </div>
            <div class="row gap-xs mt-xs" style="flex-wrap:wrap">
              ${quizSession.questions
                .map((_, idx) => {
                  const ans = quizSession.answers[idx] !== null;
                  const mk = quizSession.marked[idx];
                  const active = idx === quizSession.index;
                  const style = active
                    ? 'background:var(--primary);color:#fff;border-color:var(--primary)'
                    : mk
                      ? 'background:var(--amber);color:#171B2C'
                      : ans
                        ? 'background:var(--success-soft);color:var(--success)'
                        : '';
                  return `<button type="button" class="btn btn-ghost btn-sm" style="min-width:36px;min-height:36px;padding:0;${style}" data-mock-jump="${idx}">${idx + 1}</button>`;
                })
                .join('')}
            </div>
          `
              : quizSession.answered
                ? `<button type="button" class="btn btn-primary btn-full mt-sm" id="quiz-next-btn">
                    ${quizSession.index + 1 === total ? 'Finish & Claim XP' : 'Next Question →'}
                  </button>`
                : ''
          }
        </div>
      </div>
    `;

    function lockSprintAnswer(chosenIndex) {
      if (quizSession.answered) return;
      stopQuizTimer();
      quizSession.answered = true;
      quizSession.answers[quizSession.index] = chosenIndex;
      if (quizSession.soundOn) Utils.playQuizTone(chosenIndex === q.answer);
      renderQuiz(container);
    }

    if (isMock) {
      quizTimer = global.setInterval(() => {
        quizSession.examTimeLeft -= 1;
        const countEl = container.querySelector('#quiz-countdown');
        const barEl = container.querySelector('#quiz-time-bar');
        if (countEl) countEl.textContent = Utils.formatClock(Math.max(0, quizSession.examTimeLeft));
        if (barEl) {
          barEl.style.width = `${Math.max(0, (quizSession.examTimeLeft / quizSession.examDuration) * 100)}%`;
        }
        if (quizSession.examTimeLeft <= 0) {
          finalizeSession();
        }
      }, 1000);
    } else if (!quizSession.answered) {
      quizTimer = global.setInterval(() => {
        quizSession.timeLeft -= 1;
        const countEl = container.querySelector('#quiz-countdown');
        const barEl = container.querySelector('#quiz-time-bar');
        if (countEl) countEl.textContent = `${Math.max(0, quizSession.timeLeft)}s`;
        if (barEl) {
          barEl.style.width = `${Math.max(0, (quizSession.timeLeft / CONFIG.QUIZ_SECONDS_PER_QUESTION) * 100)}%`;
        }
        if (quizSession.timeLeft <= 0) {
          lockSprintAnswer(-1);
        }
      }, 1000);
    }

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.quizOpt);
        if (isMock) {
          quizSession.answers[quizSession.index] = chosen;
          if (quizSession.soundOn) Utils.playQuizTone(chosen === q.answer);
          renderQuiz(container);
        } else {
          lockSprintAnswer(chosen);
        }
      });
    });

    container.querySelector('#quiz-save-single-vault')?.addEventListener('click', () => {
      const added = saveQuestionToVault(student.id, q);
      Utils.showToast(added ? 'Saved to Difficult Vault ✓' : 'Marked difficult in Vault');
    });

    container.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
      if (quizSession.index + 1 < total) {
        quizSession.index += 1;
        quizSession.timeLeft = CONFIG.QUIZ_SECONDS_PER_QUESTION;
        quizSession.answered = false;
        renderQuiz(container);
      } else {
        finalizeSession();
      }
    });

    container.querySelector('#mock-prev-btn')?.addEventListener('click', () => {
      if (quizSession.index > 0) {
        quizSession.index -= 1;
        renderQuiz(container);
      }
    });
    container.querySelector('#mock-next-btn')?.addEventListener('click', () => {
      if (quizSession.index + 1 < total) {
        quizSession.index += 1;
        renderQuiz(container);
      }
    });
    container.querySelector('#mock-mark-btn')?.addEventListener('click', () => {
      quizSession.marked[quizSession.index] = !quizSession.marked[quizSession.index];
      renderQuiz(container);
    });
    container.querySelectorAll('[data-mock-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizSession.index = Number(btn.dataset.mockJump);
        renderQuiz(container);
      });
    });
    container.querySelector('#mock-submit-btn')?.addEventListener('click', () => {
      const unanswered = quizSession.answers.filter((a) => a === null).length;
      if (unanswered > 0) {
        Components.openConfirm({
          title: 'Submit Mock Exam?',
          message: `You still have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. Submit now?`,
          confirmLabel: 'Submit Exam',
          onConfirm: finalizeSession,
        });
      } else {
        finalizeSession();
      }
    });

    container.querySelector('#quiz-sound-btn').addEventListener('click', () => {
      quizSession.soundOn = !quizSession.soundOn;
      renderQuiz(container);
    });

    container.querySelector('#quiz-exit-btn').addEventListener('click', () => {
      stopQuizTimer();
      quizSession = null;
      renderQuiz(container);
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderQuiz = renderQuiz;
  StudyPass.Features.stopQuizTimer = stopQuizTimer;
})(window);
