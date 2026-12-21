(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let researchFilter = 'all';

  function stopCareerRenderer() {}

  function renderCareer(container) {
    stopCareerRenderer();
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Profile', 'Sign in to access your Career & Research Hub.', 'briefcase');
      return;
    }

    const careerGoals = Store.getCareerGoals(student.id);
    const researchPapers = Store.getResearchPapers(student.id);
    const internships = Store.getInternships(student.id);
    const resumeItems = Store.getResumeItems(student.id);
    const streakFreeze = Store.getStreakFreezes(student.id);
    const alreadyCheckedIn = Store.hasCheckedInToday(student.id);
    const achievementCtx = Store.getAchievementContext(student.id);

    const activeGoalCount = careerGoals.filter((g) => g.status === 'Active').length;
    const completedGoalCount = careerGoals.filter((g) => g.status === 'Completed').length;
    const draftPapers = researchPapers.filter((p) => p.status === 'Draft').length;
    const appliedInternships = internships.filter((i) => i.status === 'Applied').length;
    const resumeComplete = Boolean(achievementCtx.resumeComplete);

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Career &amp; Research Hub</h1>
            <p class="muted text-sm">Build your profile beyond the library — research, internships &amp; resume.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="#home">Back</button>
        </div>

        <div class="checkin-banner ${alreadyCheckedIn ? 'checkin-done' : ''}">
          <div class="checkin-copy">
            ${alreadyCheckedIn
              ? `<strong>✓ Checked In Today</strong><span>+${CONFIG.DAILY_CHECKIN_REWARD_XP} XP claimed · Streak protected 🔥</span>`
              : `<strong>Daily Study Check-In</strong><span>Claim ${CONFIG.DAILY_CHECKIN_REWARD_XP} XP + streak bonus for logging today</span>`}
          </div>
          <button type="button" class="btn ${alreadyCheckedIn ? 'btn-ghost' : 'btn-primary'} btn-sm" id="career-checkin-btn" ${alreadyCheckedIn ? 'disabled' : ''}>
            ${alreadyCheckedIn ? 'Done Today' : 'Check In +XP'}
          </button>
        </div>

        <div class="card row-between">
          <div class="flex-1 min-w-0">
            <span class="muted text-xs">Streak Freeze</span>
            <strong class="mt-xs" style="display:block">Protect your ${student.streak}d streak</strong>
            <p class="muted text-xs mt-xs">Skip one missed day without breaking your run. ${streakFreeze.remaining} left.</p>
          </div>
          <div class="row gap-xs">
            ${streakFreeze.remaining > 0
              ? `<button type="button" class="btn btn-amber btn-sm" id="career-use-freeze">Use Freeze (${streakFreeze.remaining})</button>`
              : `<span class="badge badge-pending">None left</span>`}
          </div>
        </div>

        <!-- Bento KPIs -->
        <div class="grid-2">
          ${Components.renderBentoKpi({
            icon: 'target',
            tone: 'indigo',
            badge: 'Goals',
            badgeClass: 'badge-you',
            value: activeGoalCount,
            label: 'Active Goals',
            sub: `${completedGoalCount} completed`,
          })}
          ${Components.renderBentoKpi({
            icon: 'research',
            tone: 'green',
            badge: 'Research',
            badgeClass: 'badge-approved',
            value: researchPapers.length,
            label: 'Research Papers',
            sub: `${draftPapers} draft`,
          })}
          ${Components.renderBentoKpi({
            icon: 'briefcase',
            tone: 'amber',
            badge: 'Internships',
            badgeClass: 'badge-pending',
            value: appliedInternships,
            label: 'Applications',
            sub: `${internships.length} total tracked`,
          })}
          ${Components.renderBentoKpi({
            icon: 'rocket',
            tone: 'purple',
            badge: resumeComplete ? 'Ready' : 'Draft',
            badgeClass: resumeComplete ? 'badge-approved' : 'badge-pending',
            value: resumeItems.length,
            label: 'Resume Items',
            sub: resumeComplete ? 'Profile complete' : 'Build your resume',
          })}
        </div>

        <!-- Career Goals Section -->
        <div class="card stack">
          <div class="row-between mb-sm">
            <div>
              <h3 class="card-title">Career Goals (${activeGoalCount} active)</h3>
              <p class="muted text-xs">Set targets across ${CONFIG.CAREER_TRACKS.length} career tracks</p>
            </div>
            <button type="button" class="link-btn" id="career-add-goal-toggle">+ Add Goal</button>
          </div>

          <form id="career-goal-form" class="stack hidden mb-sm">
            <div class="grid-2">
              <input type="text" id="cg-title" class="input" placeholder="Goal title (e.g. Crack GATE 2027)" required />
              <select id="cg-track" class="input">
                ${CONFIG.CAREER_TRACKS.map((t) => `<option value="${Utils.escapeHtml(t)}">${Utils.escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div class="grid-2">
              <input type="date" id="cg-target-date" class="input" />
              <select id="cg-status" class="input">
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
            <textarea id="cg-notes" class="input" rows="2" placeholder="Notes / milestones..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Save Goal</button>
          </form>

          <div class="stack" style="gap:6px">
            ${careerGoals.length
              ? careerGoals.map((g) => `
                <div class="entity-row">
                  <div class="entity-copy">
                    <strong>${Utils.escapeHtml(g.title)}</strong>
                    <p>${Utils.escapeHtml(g.track)} · ${Utils.escapeHtml(g.status)}${g.targetDate ? ` · Target: ${Utils.escapeHtml(g.targetDate)}` : ''}</p>
                  </div>
                  <div class="row gap-xs">
                    <span class="badge ${g.status === 'Completed' ? 'badge-approved' : g.status === 'Active' ? 'badge-you' : 'badge-pending'}">${Utils.escapeHtml(g.status)}</span>
                    <button type="button" class="icon-btn-sm" data-cg-delete="${g.id}" aria-label="Delete goal">${Components.iconSvg('trash', 15)}</button>
                  </div>
                </div>
              `).join('')
              : '<p class="muted text-sm">No career goals yet. Add your first goal to start tracking.</p>'
            }
          </div>
        </div>

        <!-- Research Papers Section -->
        <div class="card stack">
          <div class="row-between mb-sm">
            <div>
              <h3 class="card-title">Research &amp; Publications (${researchPapers.length})</h3>
              <p class="muted text-xs">Log papers, projects &amp; publications under research tracks.</p>
            </div>
            <button type="button" class="link-btn" id="career-add-paper-toggle">+ Add Paper</button>
          </div>

          <form id="career-paper-form" class="stack hidden mb-sm">
            <div class="grid-2">
              <input type="text" id="rp-title" class="input" placeholder="Paper / project title" required />
              <select id="rp-track" class="input">
                ${CONFIG.RESEARCH_TRACKS.map((t) => `<option value="${Utils.escapeHtml(t)}">${Utils.escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div class="grid-2">
              <input type="text" id="rp-journal" class="input" placeholder="Journal / conference (optional)" />
              <select id="rp-status" class="input">
                <option value="Draft">Draft</option>
                <option value="Submitted">Submitted</option>
                <option value="Published">Published</option>
              </select>
            </div>
            <input type="date" id="rp-published-at" class="input" />
            <textarea id="rp-abstract" class="input" rows="2" placeholder="Abstract / key takeaway..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Save Paper</button>
          </form>

          <div class="stack" style="gap:6px">
            ${researchPapers.length
              ? researchPapers.map((p) => `
                <div class="entity-row">
                  <div class="entity-copy">
                    <strong>${Utils.escapeHtml(p.title)}</strong>
                    <p>${Utils.escapeHtml(p.track)} · ${Utils.escapeHtml(p.status)}${p.journal ? ` · ${Utils.escapeHtml(p.journal)}` : ''}</p>
                  </div>
                  <div class="row gap-xs">
                    <span class="research-track-pill">${Utils.escapeHtml(p.status)}</span>
                    <button type="button" class="icon-btn-sm" data-rp-delete="${p.id}" aria-label="Delete paper">${Components.iconSvg('trash', 15)}</button>
                  </div>
                </div>
              `).join('')
              : '<p class="muted text-sm">No research papers logged. Add your first paper or project.</p>'
            }
          </div>
        </div>

        <!-- Internship Tracker Section -->
        <div class="card stack">
          <div class="row-between mb-sm">
            <div>
              <h3 class="card-title">Internship &amp; Job Tracker (${internships.length})</h3>
              <p class="muted text-xs">Track applications, status, and follow-ups.</p>
            </div>
            <button type="button" class="link-btn" id="career-add-internship-toggle">+ Add Application</button>
          </div>

          <form id="career-internship-form" class="stack hidden mb-sm">
            <div class="grid-2">
              <input type="text" id="in-company" class="input" placeholder="Company name" required />
              <input type="text" id="in-role" class="input" placeholder="Role / position" required />
            </div>
            <div class="grid-2">
              <select id="in-status" class="input">
                <option value="Applied">Applied</option>
                <option value="Interview">Interview</option>
                <option value="Offer">Offer</option>
                <option value="Rejected">Rejected</option>
                <option value="Accepted">Accepted</option>
              </select>
              <input type="date" id="in-applied-at" class="input" />
            </div>
            <textarea id="in-notes" class="input" rows="2" placeholder="Contact, referral, next steps..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Save Application</button>
          </form>

          <div class="stack" style="gap:6px">
            ${internships.length
              ? internships.map((i) => `
                <div class="entity-row">
                  <div class="entity-copy">
                    <strong>${Utils.escapeHtml(i.company)}</strong>
                    <p>${Utils.escapeHtml(i.role)} · ${Utils.escapeHtml(i.status)} · Applied ${Utils.formatDateTime(i.appliedAt)}</p>
                  </div>
                  <div class="row gap-xs">
                    <span class="badge ${i.status === 'Offer' || i.status === 'Accepted' ? 'badge-approved' : i.status === 'Rejected' ? 'badge-rejected' : 'badge-pending'}">${Utils.escapeHtml(i.status)}</span>
                    <button type="button" class="icon-btn-sm" data-in-delete="${i.id}" aria-label="Delete application">${Components.iconSvg('trash', 15)}</button>
                  </div>
                </div>
              `).join('')
              : '<p class="muted text-sm">No applications tracked. Add your first internship or job application.</p>'
            }
          </div>
        </div>

        <!-- Resume Builder Section -->
        <div class="card stack">
          <div class="row-between mb-sm">
            <div>
              <h3 class="card-title">Resume Builder (${resumeItems.length} items)</h3>
              <p class="muted text-xs">Add education, skills, projects &amp; experience sections.</p>
            </div>
            <button type="button" class="link-btn" id="career-add-resume-toggle">+ Add Item</button>
          </div>

          <form id="career-resume-form" class="stack hidden mb-sm">
            <div class="grid-2">
              <select id="rs-section" class="input">
                <option value="Education">Education</option>
                <option value="Skills">Skills</option>
                <option value="Projects">Projects</option>
                <option value="Experience">Experience</option>
                <option value="Certifications">Certifications</option>
              </select>
              <input type="text" id="rs-order" class="input" placeholder="Order (optional number)" />
            </div>
            <textarea id="rs-content" class="input" rows="3" placeholder="Enter resume content (e.g. B.Tech CSE — XYZ University)..." required></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Add to Resume</button>
          </form>

          <div class="stack" style="gap:6px">
            ${resumeItems.length
              ? resumeItems.sort((a, b) => (a.order || 0) - (b.order || 0)).map((r) => `
                <div class="entity-row">
                  <div class="entity-copy">
                    <strong>${Utils.escapeHtml(r.section)}</strong>
                    <p>${Utils.escapeHtml(r.content)}</p>
                  </div>
                  <div class="row gap-xs">
                    <button type="button" class="icon-btn-sm" data-rs-delete="${r.id}" aria-label="Delete item">${Components.iconSvg('trash', 15)}</button>
                  </div>
                </div>
              `).join('')
              : '<p class="muted text-sm">No resume items yet. Build your profile section by section.</p>'
            }
            <div class="row gap-xs mt-sm">
              <button type="button" class="btn btn-ghost btn-sm" id="career-resume-complete">
                ${resumeComplete ? '✓ Resume Complete' : 'Mark Resume Complete'}
              </button>
              <span class="muted text-xs">${resumeComplete ? '+XP bonus awarded' : 'Unlocks completion badge'}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#career-checkin-btn').addEventListener('click', () => {
      const res = Store.checkInToday(student.id);
      if (res.ok) {
        Utils.showToast(`Checked in! +${res.item.xpAwarded} XP`, 'success');
        renderCareer(container);
      } else {
        Utils.showToast(res.reason, 'warning');
      }
    });

    const freezeBtn = container.querySelector('#career-use-freeze');
    if (freezeBtn) {
      freezeBtn.addEventListener('click', () => {
        const res = Store.useStreakFreeze(student.id);
        if (res.ok) {
          Utils.showToast('Streak freeze used — your run is protected 🛡️', 'success');
          renderCareer(container);
        } else {
          Utils.showToast(res.reason, 'warning');
        }
      });
    }

    const cgForm = container.querySelector('#career-goal-form');
    container.querySelector('#career-add-goal-toggle').addEventListener('click', () => cgForm.classList.toggle('hidden'));
    cgForm.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.addCareerGoal(student.id, {
        title: container.querySelector('#cg-title').value,
        track: container.querySelector('#cg-track').value,
        targetDate: container.querySelector('#cg-target-date').value || null,
        status: container.querySelector('#cg-status').value,
        notes: container.querySelector('#cg-notes').value,
      });
      Utils.showToast('Career goal added');
      renderCareer(container);
    });
    container.querySelectorAll('[data-cg-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteCareerGoal(btn.dataset.cgDelete);
        Utils.showToast('Goal removed');
        renderCareer(container);
      });
    });

    const rpForm = container.querySelector('#career-paper-form');
    container.querySelector('#career-add-paper-toggle').addEventListener('click', () => rpForm.classList.toggle('hidden'));
    rpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.addResearchPaper(student.id, {
        title: container.querySelector('#rp-title').value,
        track: container.querySelector('#rp-track').value,
        status: container.querySelector('#rp-status').value,
        journal: container.querySelector('#rp-journal').value,
        publishedAt: container.querySelector('#rp-published-at').value || null,
        abstract: container.querySelector('#rp-abstract').value,
      });
      Utils.showToast('Research paper logged');
      renderCareer(container);
    });
    container.querySelectorAll('[data-rp-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteResearchPaper(btn.dataset.rpDelete);
        Utils.showToast('Paper removed');
        renderCareer(container);
      });
    });

    const inForm = container.querySelector('#career-internship-form');
    container.querySelector('#career-add-internship-toggle').addEventListener('click', () => inForm.classList.toggle('hidden'));
    inForm.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.addInternship(student.id, {
        company: container.querySelector('#in-company').value,
        role: container.querySelector('#in-role').value,
        status: container.querySelector('#in-status').value,
        appliedAt: container.querySelector('#in-applied-at').value || new Date().toISOString(),
        notes: container.querySelector('#in-notes').value,
      });
      Utils.showToast('Application tracked');
      renderCareer(container);
    });
    container.querySelectorAll('[data-in-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteInternship(btn.dataset.inDelete);
        Utils.showToast('Application removed');
        renderCareer(container);
      });
    });

    const rsForm = container.querySelector('#career-resume-form');
    container.querySelector('#career-add-resume-toggle').addEventListener('click', () => rsForm.classList.toggle('hidden'));
    rsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      Store.addResumeItem(student.id, {
        section: container.querySelector('#rs-section').value,
        content: container.querySelector('#rs-content').value,
        order: container.querySelector('#rs-order').value || undefined,
      });
      Utils.showToast('Resume item added');
      renderCareer(container);
    });
    container.querySelectorAll('[data-rs-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteResumeItem(btn.dataset.rsDelete);
        Utils.showToast('Item removed');
        renderCareer(container);
      });
    });

    const rsCompleteBtn = container.querySelector('#career-resume-complete');
    if (rsCompleteBtn) {
      rsCompleteBtn.addEventListener('click', () => {
        const next = !resumeComplete;
        Store.setResumeComplete(student.id, next);
        Utils.showToast(next ? 'Resume marked complete +XP ✓' : 'Resume reset to draft');
        renderCareer(container);
      });
    }
  }

  function renderResearch(container) {
    stopCareerRenderer();
    const { Store, Utils, Components } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Profile', 'Sign in to view your research library.', 'research');
      return;
    }

    const papers = Store.getResearchPapers(student.id);
    const tracks = [...new Set(papers.map((p) => p.track))];
    const visible = researchFilter === 'all' ? papers : papers.filter((p) => p.track === researchFilter);

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Research &amp; Publications</h1>
            <p class="muted text-sm">${papers.length} papers logged across ${tracks.length} tracks</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="#career">Back to Hub</button>
        </div>

        <div class="pill-tabs">
          <button type="button" class="pill-tab ${researchFilter === 'all' ? 'active' : ''}" data-rp-filter="all">All (${papers.length})</button>
          ${tracks.map((t) => `
            <button type="button" class="pill-tab ${researchFilter === t ? 'active' : ''}" data-rp-filter="${Utils.escapeHtml(t)}">${Utils.escapeHtml(t)}</button>
          `).join('')}
        </div>

        <div class="stack" style="gap:6px">
          ${visible.length
            ? visible.map((p) => `
              <div class="card entity-row">
                <div class="flex-1 min-w-0">
                  <div class="row gap-xs">
                    <span class="badge badge-${p.status === 'Published' ? 'approved' : p.status === 'Submitted' ? 'pending' : 'you'}">${Utils.escapeHtml(p.status)}</span>
                    <span class="research-track-pill">${Utils.escapeHtml(p.track)}</span>
                  </div>
                  <strong class="mt-xs" style="display:block">${Utils.escapeHtml(p.title)}</strong>
                  ${p.journal ? `<p class="muted text-xs mt-xs">📄 ${Utils.escapeHtml(p.journal)}</p>` : ''}
                  ${p.publishedAt ? `<p class="muted text-xs mt-xs">📅 ${Utils.formatDateTime(p.publishedAt)}</p>` : ''}
                  ${p.abstract ? `<p class="muted text-xs mt-xs">${Utils.escapeHtml(p.abstract)}</p>` : ''}
                </div>
                <button type="button" class="icon-btn-sm" data-rp-delete="${p.id}" aria-label="Delete paper">${Components.iconSvg('trash', 16)}</button>
              </div>
            `).join('')
            : Components.emptyState('No Research Papers', 'Add your first research paper or project from the Career Hub.', 'research')
          }
        </div>
      </div>
    `;

    container.querySelectorAll('[data-rp-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        researchFilter = btn.dataset.rpFilter;
        renderResearch(container);
      });
    });

    container.querySelectorAll('[data-rp-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.deleteResearchPaper(btn.dataset.rpDelete);
        Utils.showToast('Paper removed');
        renderResearch(container);
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderCareer = renderCareer;
  StudyPass.Features.renderResearch = renderResearch;
  StudyPass.Features.stopCareerRenderer = stopCareerRenderer;
})(window);
