(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let activeTab = 'flashcards'; // 'flashcards' | 'notes' | 'difficult' | 'history'
  let searchQuery = '';
  let subjectFilter = 'All';
  let categoryFilter = 'All';
  let cardIndex = 0;
  let cardFlipped = false;
  let editingId = null;
  let formOpen = false;

  function todayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function renderVault(container) {
    const { Store, Utils, Components } = StudyPass;
    const student = Store.getCurrentStudent();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in to access your Smart Revision Vault.', 'star');
      return;
    }

    const allNotes = Store.getVault(student.id);
    const history = Store.getRevisionHistory(student.id);
    const today = todayIsoDate();

    const subjects = ['All', ...new Set(allNotes.map((n) => n.subject).filter(Boolean))];
    const categories = ['All', 'Concept Note', 'Q&A Flashcard', 'Formula', 'Difficult Question'];

    const dueNotes = allNotes.filter(
      (n) => !n.nextReviewDate || n.nextReviewDate <= today || n.reviewTag === 'Revise in 1d'
    );
    const difficultNotes = allNotes.filter((n) => n.isDifficult || n.category === 'Difficult Question');
    const masteredNotes = allNotes.filter((n) => (n.masteredCount || 0) >= 2);
    const remindersDue = allNotes.filter((n) => n.reminderOn !== false && (!n.nextReviewDate || n.nextReviewDate <= today));

    const filteredNotes = allNotes.filter((n) => {
      const matchSubj = subjectFilter === 'All' || n.subject === subjectFilter;
      const matchCat = categoryFilter === 'All' || (n.category || 'Concept Note') === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        (n.question || '').toLowerCase().includes(q) ||
        (n.note || '').toLowerCase().includes(q) ||
        (n.subject || '').toLowerCase().includes(q) ||
        (n.tags || []).some((t) => t.toLowerCase().includes(q));
      return matchSubj && matchCat && matchSearch;
    });

    const deckSource = dueNotes.length ? dueNotes : filteredNotes;
    const safeIdx = deckSource.length ? ((cardIndex % deckSource.length) + deckSource.length) % deckSource.length : 0;
    const activeCard = deckSource[safeIdx] || null;
    const editingNote = editingId ? allNotes.find((n) => n.id === editingId) : null;

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">Smart Revision Vault</h1>
            <p class="muted text-sm">Spaced-repetition flashcards, tagged notes &amp; difficult questions.</p>
          </div>
          <div class="row gap-xs">
            <button type="button" class="btn btn-primary btn-sm" id="vault-new-btn">+ New Card / Note</button>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="#quiz">Quiz Arena</button>
          </div>
        </div>

        <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))">
          <div class="card kpi-card">
            <span class="muted text-xs">Total Cards</span>
            <h2 class="mt-xs">${allNotes.length}</h2>
          </div>
          <div class="card kpi-card">
            <span class="muted text-xs">Due Reminders</span>
            <h2 class="mt-xs" style="color:${remindersDue.length ? 'var(--amber)' : 'var(--success)'}">${remindersDue.length}</h2>
          </div>
          <div class="card kpi-card">
            <span class="muted text-xs">Difficult Deck</span>
            <h2 class="mt-xs" style="color:var(--danger)">${difficultNotes.length}</h2>
          </div>
          <div class="card kpi-card">
            <span class="muted text-xs">Mastered (21d)</span>
            <h2 class="mt-xs" style="color:var(--success)">${masteredNotes.length}</h2>
          </div>
        </div>

        ${
          remindersDue.length
            ? `<div class="banner-urgent" role="status">
                <strong>Revision Reminder:</strong> ${remindersDue.length} card${remindersDue.length > 1 ? 's are' : ' is'} scheduled for review today to keep memory retention high.
              </div>`
            : ''
        }

        ${
          formOpen || editingNote
            ? `
          <form id="vault-editor-form" class="card stack">
            <div class="row-between">
              <h3 class="card-title">${editingNote ? 'Edit Revision Item' : 'Create Note or Q&A Flashcard'}</h3>
              <button type="button" class="btn btn-ghost btn-sm" id="vault-cancel-form">Cancel</button>
            </div>
            <div class="grid-2">
              <div class="field">
                <label class="label" for="ve-subject">Subject</label>
                <input class="input" id="ve-subject" required value="${Utils.escapeHtml(editingNote ? editingNote.subject : '')}" placeholder="e.g. DBMS, Polity, Algorithms" />
              </div>
              <div class="field">
                <label class="label" for="ve-category">Category</label>
                <select class="select" id="ve-category">
                  ${['Concept Note', 'Q&A Flashcard', 'Formula', 'Difficult Question']
                    .map(
                      (c) =>
                        `<option value="${c}" ${(editingNote ? editingNote.category : 'Q&A Flashcard') === c ? 'selected' : ''}>${c}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>
            <div class="field">
              <label class="label" for="ve-title">Title / Concept Headline</label>
              <input class="input" id="ve-title" required value="${Utils.escapeHtml(editingNote ? editingNote.title : '')}" placeholder="e.g. Binary Search Loop Invariant" />
            </div>
            <div class="field">
              <label class="label" for="ve-question">Question Prompt (Front of Flashcard)</label>
              <input class="input" id="ve-question" value="${Utils.escapeHtml(editingNote ? editingNote.question || editingNote.title : '')}" placeholder="Optional question for self-testing..." />
            </div>
            <div class="field">
              <label class="label" for="ve-note">Answer / Detailed Explanation</label>
              <textarea class="textarea" id="ve-note" required rows="3" placeholder="Concise key points, steps, or formula...">${Utils.escapeHtml(editingNote ? editingNote.note : '')}</textarea>
            </div>
            <div class="grid-2">
              <div class="field">
                <label class="label" for="ve-tags">Tags (comma separated)</label>
                <input class="input" id="ve-tags" value="${Utils.escapeHtml(editingNote && editingNote.tags ? editingNote.tags.join(', ') : '')}" placeholder="GATE CS, High-Yield, SQL" />
              </div>
              <div class="field">
                <label class="label" for="ve-schedule">Spaced Review Interval</label>
                <select class="select" id="ve-schedule">
                  ${['Revise in 1d', 'Revise in 7d', 'Revise in 21d']
                    .map(
                      (tag) =>
                        `<option value="${tag}" ${(editingNote ? editingNote.reviewTag : 'Revise in 1d') === tag ? 'selected' : ''}>${tag}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>
            <div class="row gap-md" style="flex-wrap:wrap">
              <label class="checkbox-row">
                <input type="checkbox" id="ve-difficult" ${editingNote && editingNote.isDifficult ? 'checked' : ''} />
                <span>Mark as Difficult Question</span>
              </label>
              <label class="checkbox-row">
                <input type="checkbox" id="ve-reminder" ${!editingNote || editingNote.reminderOn !== false ? 'checked' : ''} />
                <span>Enable Revision Reminder</span>
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-full">${editingNote ? 'Save Changes ✓' : 'Save to Revision Vault'}</button>
          </form>
        `
            : ''
        }

        <div class="seg-control" style="grid-template-columns:repeat(4,1fr)">
          <button type="button" class="seg-btn ${activeTab === 'flashcards' ? 'active' : ''}" data-vault-tab="flashcards">Flashcards (${deckSource.length})</button>
          <button type="button" class="seg-btn ${activeTab === 'notes' ? 'active' : ''}" data-vault-tab="notes">All Notes (${allNotes.length})</button>
          <button type="button" class="seg-btn ${activeTab === 'difficult' ? 'active' : ''}" data-vault-tab="difficult">Difficult (${difficultNotes.length})</button>
          <button type="button" class="seg-btn ${activeTab === 'history' ? 'active' : ''}" data-vault-tab="history">History (${history.length})</button>
        </div>

        ${
          activeTab === 'flashcards'
            ? `
          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Spaced Repetition Deck</h3>
              <span class="badge badge-you">${dueNotes.length ? `${dueNotes.length} Due Today` : 'All Caught Up'}</span>
            </div>
            ${
              activeCard
                ? `
              <div class="flashcard ${cardFlipped ? 'is-flipped' : ''}" id="vault-fc-box" role="button" tabindex="0" aria-label="Flip flashcard">
                <div class="row-between">
                  <span class="pill pill-indigo">${Utils.escapeHtml(activeCard.subject)} · ${Utils.escapeHtml(activeCard.category || 'Card')}</span>
                  <span class="muted text-xs">Card ${safeIdx + 1}/${deckSource.length} · ${Utils.escapeHtml(activeCard.reviewTag || 'Revise in 1d')}</span>
                </div>
                <strong class="mt-sm" style="font-size:1.05rem">${Utils.escapeHtml(activeCard.question || activeCard.title)}</strong>
                ${
                  cardFlipped
                    ? `<p class="mt-sm" style="line-height:1.55">${Utils.escapeHtml(activeCard.note)}</p>`
                    : '<p class="muted text-xs mt-sm">Tap card to reveal answer &amp; explanation…</p>'
                }
              </div>
              <div class="row gap-xs" style="flex-wrap:wrap">
                <button type="button" class="btn btn-ghost btn-sm" id="vault-fc-flip">${cardFlipped ? 'Hide Answer' : 'Show Answer'}</button>
                <button type="button" class="btn btn-ghost btn-sm" id="vault-fc-diff">${activeCard.isDifficult ? '★ Difficult' : '☆ Mark Difficult'}</button>
                <button type="button" class="btn btn-ghost btn-sm" id="vault-fc-soon">Revise Soon (1d)</button>
                <button type="button" class="btn btn-primary btn-sm" id="vault-fc-got">Got It ✓</button>
              </div>
            `
                : Components.emptyState('Deck Empty', 'Add notes or flashcards above to begin spaced repetition.', 'star')
            }
          </div>
        `
            : ''
        }

        ${
          activeTab === 'notes'
            ? `
          <div class="card stack">
            <div class="grid-2">
              <div class="field">
                <input class="input" id="vault-search-box" value="${Utils.escapeHtml(searchQuery)}" placeholder="Search title, question, tags..." />
              </div>
              <div class="field">
                <select class="select" id="vault-cat-filter">
                  ${categories
                    .map((c) => `<option value="${c}" ${categoryFilter === c ? 'selected' : ''}>${c === 'All' ? 'All Categories' : c}</option>`)
                    .join('')}
                </select>
              </div>
            </div>
            <div class="pill-scroll">
              ${subjects
                .map(
                  (s) =>
                    `<button type="button" class="chip ${subjectFilter === s ? 'active' : ''}" data-vault-subj="${Utils.escapeHtml(s)}">${Utils.escapeHtml(s)}</button>`
                )
                .join('')}
            </div>

            ${
              filteredNotes.length
                ? filteredNotes
                    .map(
                      (n) => `
                  <div class="vault-card">
                    <div class="row-between" style="flex-wrap:wrap;gap:6px">
                      <div class="row gap-xs" style="flex-wrap:wrap">
                        <span class="pill pill-indigo">${Utils.escapeHtml(n.subject)}</span>
                        <span class="pill">${Utils.escapeHtml(n.category || 'Concept Note')}</span>
                        ${n.isDifficult ? '<span class="pill pill-amber">Difficult</span>' : ''}
                      </div>
                      <span class="muted text-xs">${Utils.escapeHtml(n.reviewTag || 'Revise in 1d')}</span>
                    </div>
                    <strong class="mt-xs" style="display:block">${Utils.escapeHtml(n.title)}</strong>
                    ${n.question && n.question !== n.title ? `<p class="text-xs mt-xs" style="color:var(--primary)">Q: ${Utils.escapeHtml(n.question)}</p>` : ''}
                    <p class="muted text-xs mt-xs" style="line-height:1.5">${Utils.escapeHtml(n.note)}</p>
                    ${
                      (n.tags || []).length
                        ? `<div class="row gap-xs mt-xs" style="flex-wrap:wrap">${n.tags
                            .map((t) => `<span class="badge">#${Utils.escapeHtml(t)}</span>`)
                            .join('')}</div>`
                        : ''
                    }
                    <div class="row gap-xs mt-sm" style="flex-wrap:wrap">
                      <button type="button" class="btn btn-ghost btn-sm" data-vault-edit="${n.id}">Edit</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-vault-toggle-diff="${n.id}">${n.isDifficult ? 'Unmark Difficult' : 'Mark Difficult'}</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-vault-toggle-rem="${n.id}">${n.reminderOn === false ? 'Reminder Off' : 'Reminder On'}</button>
                      <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger)" data-vault-del="${n.id}">Delete</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : Components.emptyState('No Matching Notes', 'Try clearing filters or add a new card above.', 'star')
            }
          </div>
        `
            : ''
        }

        ${
          activeTab === 'difficult'
            ? `
          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Difficult Questions Collection</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-nav="#quiz">Practice Quizzes</button>
            </div>
            ${
              difficultNotes.length
                ? difficultNotes
                    .map(
                      (n) => `
                  <div class="vault-card">
                    <div class="row-between">
                      <span class="pill pill-amber">${Utils.escapeHtml(n.subject)}</span>
                      <span class="muted text-xs">${Utils.escapeHtml(n.reviewTag || 'Revise in 1d')}</span>
                    </div>
                    <strong class="mt-xs" style="display:block">${Utils.escapeHtml(n.question || n.title)}</strong>
                    <p class="muted text-xs mt-xs" style="line-height:1.5">${Utils.escapeHtml(n.note)}</p>
                    <div class="row gap-xs mt-sm">
                      <button type="button" class="btn btn-primary btn-sm" data-vault-master-diff="${n.id}">Mark Understood ✓</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-vault-edit="${n.id}">Edit</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : Components.emptyState('No Difficult Questions', 'Save missed quiz questions or mark tricky cards as Difficult to drill them here.', 'bolt')
            }
          </div>
        `
            : ''
        }

        ${
          activeTab === 'history'
            ? `
          <div class="card stack">
            <h3 class="card-title">Revision Activity Log</h3>
            ${
              history.length
                ? history
                    .map(
                      (h) => `
                  <div class="history-row">
                    <div>
                      <strong>${Utils.escapeHtml(h.title)}</strong>
                      <p class="muted text-xs">${Utils.escapeHtml(h.subject)} · ${Utils.formatDateTime(h.reviewedAt)}</p>
                    </div>
                    <span class="pill pill-green">${Utils.escapeHtml(h.outcome)}</span>
                  </div>
                `
                    )
                    .join('')
                : Components.emptyState('No Revision History Yet', 'Complete a flashcard review to build your spaced-repetition log.', 'clock')
            }
          </div>
        `
            : ''
        }
      </div>
    `;

    container.querySelector('#vault-new-btn')?.addEventListener('click', () => {
      editingId = null;
      formOpen = !formOpen;
      renderVault(container);
    });

    const cancelForm = container.querySelector('#vault-cancel-form');
    if (cancelForm) {
      cancelForm.addEventListener('click', () => {
        formOpen = false;
        editingId = null;
        renderVault(container);
      });
    }

    const editorForm = container.querySelector('#vault-editor-form');
    if (editorForm) {
      editorForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const subject = container.querySelector('#ve-subject').value.trim();
        const category = container.querySelector('#ve-category').value;
        const title = container.querySelector('#ve-title').value.trim();
        const question = container.querySelector('#ve-question').value.trim();
        const note = container.querySelector('#ve-note').value.trim();
        const tags = container.querySelector('#ve-tags').value.trim();
        const reviewTag = container.querySelector('#ve-schedule').value;
        const isDifficult = container.querySelector('#ve-difficult').checked;
        const reminderOn = container.querySelector('#ve-reminder').checked;

        if (!subject || !title || !note) return;

        if (editingId) {
          Store.updateVaultNote(editingId, {
            subject,
            category,
            title,
            question: question || title,
            note,
            tags,
            reviewTag,
            isDifficult,
            reminderOn,
          });
          Utils.showToast('Revision item updated ✓');
        } else {
          Store.addVaultNote(student.id, {
            subject,
            category,
            title,
            question: question || title,
            note,
            tags,
            reviewTag,
            isDifficult,
            reminderOn,
          });
          Utils.showToast('Added to Smart Revision Vault ✓');
        }
        editingId = null;
        formOpen = false;
        renderVault(container);
      });
    }

    container.querySelectorAll('[data-vault-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.vaultTab;
        renderVault(container);
      });
    });

    const searchBox = container.querySelector('#vault-search-box');
    if (searchBox) {
      searchBox.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderVault(container);
        const ref = container.querySelector('#vault-search-box');
        if (ref) {
          ref.focus();
          ref.setSelectionRange(searchQuery.length, searchQuery.length);
        }
      });
    }

    const catFilter = container.querySelector('#vault-cat-filter');
    if (catFilter) {
      catFilter.addEventListener('change', (e) => {
        categoryFilter = e.target.value;
        renderVault(container);
      });
    }

    container.querySelectorAll('[data-vault-subj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subjectFilter = btn.dataset.vaultSubj;
        renderVault(container);
      });
    });

    const fcBox = container.querySelector('#vault-fc-box');
    const flipCard = () => {
      cardFlipped = !cardFlipped;
      renderVault(container);
    };
    if (fcBox) {
      fcBox.addEventListener('click', flipCard);
      fcBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flipCard();
        }
      });
    }

    const fcFlipBtn = container.querySelector('#vault-fc-flip');
    if (fcFlipBtn) fcFlipBtn.addEventListener('click', flipCard);

    const fcDiffBtn = container.querySelector('#vault-fc-diff');
    if (fcDiffBtn && activeCard) {
      fcDiffBtn.addEventListener('click', () => {
        Store.toggleVaultDifficult(activeCard.id);
        renderVault(container);
      });
    }

    const fcSoon = container.querySelector('#vault-fc-soon');
    if (fcSoon && activeCard) {
      fcSoon.addEventListener('click', () => {
        Store.reviewFlashcard(activeCard.id, false);
        cardIndex += 1;
        cardFlipped = false;
        Utils.showToast('Scheduled for 1-day review');
        renderVault(container);
      });
    }

    const fcGot = container.querySelector('#vault-fc-got');
    if (fcGot && activeCard) {
      fcGot.addEventListener('click', () => {
        Store.reviewFlashcard(activeCard.id, true);
        cardIndex += 1;
        cardFlipped = false;
        Utils.showToast('Mastered! Interval extended ✓');
        renderVault(container);
      });
    }

    container.querySelectorAll('[data-vault-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingId = btn.dataset.vaultEdit;
        formOpen = true;
        renderVault(container);
      });
    });

    container.querySelectorAll('[data-vault-toggle-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.toggleVaultDifficult(btn.dataset.vaultToggleDiff);
        renderVault(container);
      });
    });

    container.querySelectorAll('[data-vault-toggle-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.toggleVaultReminder(btn.dataset.vaultToggleRem);
        Utils.showToast('Reminder preference updated');
        renderVault(container);
      });
    });

    container.querySelectorAll('[data-vault-master-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.reviewFlashcard(btn.dataset.vaultMasterDiff, true);
        Utils.showToast('Marked understood and moved out of Difficult deck ✓');
        renderVault(container);
      });
    });

    container.querySelectorAll('[data-vault-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Components.openConfirm({
          title: 'Delete Revision Item?',
          message: 'This note or flashcard will be permanently removed from your vault.',
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: () => {
            Store.deleteVaultNote(btn.dataset.vaultDel);
            Utils.showToast('Note removed');
            renderVault(container);
          },
        });
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderVault = renderVault;
})(window);
