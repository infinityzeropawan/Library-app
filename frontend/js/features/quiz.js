(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let quizTimer = null;
  let quizSession = null;

  function stopQuizTimer() {
    if (quizTimer) {
      global.clearInterval(quizTimer);
      quizTimer = null;
    }
  }

  function renderQuiz(container) {
    stopQuizTimer();
    const { Store, Utils, Components, CONFIG, QUESTIONS } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in first to earn Quiz XP.', 'bolt');
      return;
    }

    if (!quizSession) {
      const recentResults = Store.getQuizResults().filter((r) => r.studentId === student.id).slice(0, 5);
      const categories = Object.keys(QUESTIONS);

      container.innerHTML = `
        <div class="stack">
          <div class="row-between">
            <div>
              <h1 class="page-title">Quiz Arena</h1>
              <p class="muted text-sm">15s per question · Earn XP &amp; unlock badges.</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="#home">Back</button>
          </div>

          <div class="card row-between">
            <div>
              <span class="muted text-xs">Your Quiz XP</span>
              <h2 class="mt-xs">${student.quizXP || 0} XP</h2>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="#leaderboard">Quiz Leaderboard</button>
          </div>

          <div class="grid-2">
            ${categories
              .map(
                (cat) => `
              <button type="button" class="card quiz-cat-card" data-start-quiz="${Utils.escapeHtml(cat)}">
                <span class="quick-icon tone-indigo">${Components.iconSvg('bolt', 18)}</span>
                <strong class="mt-xs">${Utils.escapeHtml(cat)}</strong>
                <span class="muted text-xs">${QUESTIONS[cat].length} Questions · +${QUESTIONS[cat].length * CONFIG.QUIZ_XP_PER_CORRECT} XP max</span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="card stack">
            <h3 class="card-title">Recent Attempts</h3>
            ${
              recentResults.length
                ? recentResults
                    .map(
                      (r) => `
                    <div class="history-row">
                      <div>
                        <strong>${Utils.escapeHtml(r.category)}</strong>
                        <p class="muted text-xs">${Utils.formatDateTime(r.completedAt)}</p>
                      </div>
                      <div style="text-align:right">
                        <strong>${r.score}/${r.total}</strong>
                        <p class="text-xs" style="color:var(--success)">+${r.xp} XP</p>
                      </div>
                    </div>
                  `
                    )
                    .join('')
                : '<p class="muted text-sm">Pick any category above to play your first sprint.</p>'
            }
          </div>
        </div>
      `;

      container.querySelectorAll('[data-start-quiz]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.startQuiz;
          quizSession = {
            category: cat,
            questions: QUESTIONS[cat],
            index: 0,
            score: 0,
            timeLeft: CONFIG.QUIZ_SECONDS_PER_QUESTION,
            answered: false,
            selected: null,
            soundOn: false,
            startedAt: Date.now(),
            finished: false,
          };
          renderQuiz(container);
        });
      });
      return;
    }

    if (quizSession.finished) {
      const elapsedSec = Math.max(1, Math.round((Date.now() - quizSession.startedAt) / 1000));
      const xpEarned = quizSession.score * CONFIG.QUIZ_XP_PER_CORRECT;

      container.innerHTML = `
        <div class="card stack" style="text-align:center;align-items:center">
          <div class="check-hero" style="background:var(--primary)">${Components.iconSvg('trophy', 34)}</div>
          <h1 class="page-title">${quizSession.score}/${quizSession.questions.length} Correct</h1>
          <p class="muted text-sm">${Utils.escapeHtml(quizSession.category)} · Finished in ${elapsedSec}s</p>
          <span class="pill pill-amber">+${xpEarned} XP Added to Profile</span>
          <div class="row gap-sm mt-sm">
            <button type="button" class="btn btn-primary" id="quiz-play-again">Play Another</button>
            <button type="button" class="btn btn-ghost" data-nav="#leaderboard">View XP Ranks</button>
          </div>
        </div>
      `;

      container.querySelector('#quiz-play-again').addEventListener('click', () => {
        quizSession = null;
        renderQuiz(container);
      });
      return;
    }

    const q = quizSession.questions[quizSession.index];
    const total = quizSession.questions.length;

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <button type="button" class="btn btn-ghost btn-sm" id="quiz-exit-btn">Exit</button>
          <span class="muted text-sm">${Utils.escapeHtml(quizSession.category)} · ${quizSession.index + 1}/${total}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="quiz-sound-btn">
            Sound: ${quizSession.soundOn ? 'On' : 'Off'}
          </button>
        </div>

        <div class="card stack">
          <div class="row-between">
            <span class="badge badge-you">15s Timer</span>
            <strong id="quiz-countdown" style="color:${quizSession.timeLeft <= 5 ? 'var(--danger)' : 'var(--primary)'}">${quizSession.timeLeft}s</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="quiz-time-bar" style="width:${(quizSession.timeLeft / CONFIG.QUIZ_SECONDS_PER_QUESTION) * 100}%"></div>
          </div>

          <h2 class="mt-xs">${Utils.escapeHtml(q.prompt)}</h2>

          <div class="stack" style="gap:10px">
            ${q.options
              .map((opt, idx) => {
                let cls = 'quiz-option';
                if (quizSession.answered) {
                  if (idx === q.answer) cls += ' is-correct';
                  else if (idx === quizSession.selected) cls += ' is-wrong';
                }
                return `<button type="button" class="${cls}" data-quiz-opt="${idx}" ${quizSession.answered ? 'disabled' : ''}>${Utils.escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>

          ${
            quizSession.answered
              ? `<button type="button" class="btn btn-primary btn-full mt-sm" id="quiz-next-btn">
                  ${quizSession.index + 1 === total ? 'Finish & Claim XP' : 'Next Question →'}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    function lockAnswer(chosenIndex) {
      if (quizSession.answered) return;
      stopQuizTimer();
      quizSession.answered = true;
      quizSession.selected = chosenIndex;
      const isCorrect = chosenIndex === q.answer;
      if (isCorrect) quizSession.score += 1;
      if (quizSession.soundOn) Utils.playQuizTone(isCorrect);
      renderQuiz(container);
    }

    if (!quizSession.answered) {
      quizTimer = global.setInterval(() => {
        quizSession.timeLeft -= 1;
        const countEl = container.querySelector('#quiz-countdown');
        const barEl = container.querySelector('#quiz-time-bar');
        if (countEl) countEl.textContent = `${Math.max(0, quizSession.timeLeft)}s`;
        if (barEl) {
          barEl.style.width = `${Math.max(0, (quizSession.timeLeft / CONFIG.QUIZ_SECONDS_PER_QUESTION) * 100)}%`;
        }
        if (quizSession.timeLeft <= 0) {
          lockAnswer(-1);
        }
      }, 1000);
    }

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => lockAnswer(Number(btn.dataset.quizOpt)));
    });

    const nextBtn = container.querySelector('#quiz-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (quizSession.index + 1 < total) {
          quizSession.index += 1;
          quizSession.timeLeft = CONFIG.QUIZ_SECONDS_PER_QUESTION;
          quizSession.answered = false;
          quizSession.selected = null;
          renderQuiz(container);
        } else {
          quizSession.finished = true;
          const xp = quizSession.score * CONFIG.QUIZ_XP_PER_CORRECT;
          const res = Store.saveQuizResult({
            studentId: student.id,
            category: quizSession.category,
            score: quizSession.score,
            total,
            xp,
          });
          Utils.showToast(`Quiz complete! +${xp} XP`);
          renderQuiz(container);
          if (res && res.unlockedBadge) {
            Components.celebrateUnlock(res.unlockedBadge);
          }
        }
      });
    }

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
