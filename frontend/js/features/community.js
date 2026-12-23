(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let commTab = 'groups'; // 'groups' | 'partners' | 'rooms' | 'notes' | 'feed'
  let roomFilter = 'ALL';
  let partnerQuery = '';
  let partnerSectionFilter = 'ALL';

  function renderCommunity(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Selected', 'Sign in to connect with study groups and partners.', 'users');
      return;
    }

    const groups = Store.getStudyGroups();
    const allStudents = Store.getStudents().filter((s) => s.status === 'approved' && s.id !== student.id);
    const friends = Store.getFriends(student.id);
    const posts = Store.getCommunityPosts(roomFilter);
    const sharedNotes = Store.getSharedNotes();
    const myVault = Store.getVault(student.id);
    const privacy = Store.getPrivacySettings(student.id);
    const reports = Store.getModerationReports();

    const pq = partnerQuery.trim().toLowerCase();
    const filteredPartners = allStudents.filter((p) => {
      const matchSec = partnerSectionFilter === 'ALL' || p.section === partnerSectionFilter;
      const matchSearch =
        !pq ||
        p.name.toLowerCase().includes(pq) ||
        (p.goal || '').toLowerCase().includes(pq) ||
        p.section.toLowerCase().includes(pq);
      return matchSec && matchSearch;
    });

    const achievementsFeed = allStudents
      .slice()
      .sort((a, b) => (b.streak || 0) - (a.streak || 0))
      .slice(0, 8);

    const rooms = ['ALL', 'GATE CS Doubt Room', 'Placement & DSA', 'SSC & Quant Prep', 'UPSC & GS Circle'];

    container.innerHTML = `
      <div class="stack">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h1 class="page-title">Student Community</h1>
            <p class="muted text-sm">Study circles, group Pomodoro rooms, shared notes &amp; safe moderation.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="#leaderboard">Leaderboard</button>
        </div>

        <!-- Privacy Quick Bar -->
        <div class="card row-between" style="flex-wrap:wrap;gap:8px">
          <div class="row gap-xs" style="flex-wrap:wrap">
            <span class="badge badge-you">Privacy Shield</span>
            <label class="checkbox-row text-xs">
              <input type="checkbox" data-comm-priv="shareStudyStatus" ${privacy.shareStudyStatus !== false ? 'checked' : ''} />
              <span>Share live study status</span>
            </label>
            <label class="checkbox-row text-xs">
              <input type="checkbox" data-comm-priv="allowGroupInvites" ${privacy.allowGroupInvites !== false ? 'checked' : ''} />
              <span>Allow group invites</span>
            </label>
          </div>
          <span class="muted text-xs">${reports.length} moderation log(s)</span>
        </div>

        <div class="pill-tabs" role="tablist">
          <button type="button" class="pill-tab ${commTab === 'groups' ? 'active' : ''}" data-comm-tab="groups">Groups &amp; Focus Rooms (${groups.length})</button>
          <button type="button" class="pill-tab ${commTab === 'partners' ? 'active' : ''}" data-comm-tab="partners">Partners (${friends.length})</button>
          <button type="button" class="pill-tab ${commTab === 'rooms' ? 'active' : ''}" data-comm-tab="rooms">Discussion (${posts.length})</button>
          <button type="button" class="pill-tab ${commTab === 'notes' ? 'active' : ''}" data-comm-tab="notes">Shared Notes (${sharedNotes.length})</button>
          <button type="button" class="pill-tab ${commTab === 'feed' ? 'active' : ''}" data-comm-tab="feed">Achievements</button>
        </div>

        ${
          commTab === 'groups'
            ? `
          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Study Groups &amp; Live Focus Rooms</h3>
              <button type="button" class="link-btn" id="comm-create-group-toggle">+ New Group</button>
            </div>

            <form id="comm-group-form" class="stack hidden">
              <div class="grid-2">
                <input type="text" id="grp-name" class="input" required placeholder="Group name (e.g. Morning GATE Sprint)" />
                <input type="text" id="grp-exam" class="input" required placeholder="Target Exam / Track" />
              </div>
              <div class="grid-2">
                <input type="number" id="grp-hours" class="input" min="1" max="16" value="5" placeholder="Daily target hours" />
                <button type="submit" class="btn btn-primary btn-sm">Create Study Group</button>
              </div>
            </form>

            ${
              groups.length
                ? groups
                    .map((g) => {
                      const isMember = (g.members || []).includes(student.id);
                      return `
                    <div class="vault-card stack" style="gap:8px">
                      <div class="row-between" style="flex-wrap:wrap;gap:6px">
                        <div>
                          <strong>${Utils.escapeHtml(g.name)}</strong>
                          <p class="muted text-xs">${Utils.escapeHtml(g.exam)} · ${Utils.escapeHtml(g.libraryName)} · Target ${g.dailyTargetHours}h/day</p>
                        </div>
                        <span class="pill pill-green">${g.activeFocusCount} studying now</span>
                      </div>
                      <div class="row-between" style="flex-wrap:wrap;gap:6px">
                        <span class="muted text-xs">${(g.members || []).length} members</span>
                        <div class="row gap-xs">
                          <button type="button" class="btn btn-ghost btn-sm" data-grp-toggle="${g.id}">${isMember ? 'Leave Group' : 'Join Group'}</button>
                          <button type="button" class="btn btn-primary btn-sm" data-grp-focus="${g.id}">Join Focus Room ⚡</button>
                        </div>
                      </div>
                    </div>
                  `;
                    })
                    .join('')
                : Components.emptyState('No Groups Yet', 'Create a study group to coordinate Pomodoro sessions.', 'users')
            }
          </div>
        `
            : ''
        }

        ${
          commTab === 'partners'
            ? `
          <div class="card stack">
            <h3 class="card-title">Discover Study Partners</h3>
            <div class="grid-2">
              <input type="search" id="partner-search-box" class="input" value="${Utils.escapeHtml(partnerQuery)}" placeholder="Search by name, goal, or section..." />
              <select id="partner-section-select" class="input">
                <option value="ALL">All Sections</option>
                ${CONFIG.SECTIONS.map(
                  (sec) => `<option value="${sec}" ${partnerSectionFilter === sec ? 'selected' : ''}>${sec}</option>`
                ).join('')}
              </select>
            </div>
            <div class="list-divide">
              ${
                filteredPartners.length
                  ? filteredPartners
                      .slice(0, 12)
                      .map((p) => {
                        const isFriend = friends.includes(p.id);
                        return `
                      <div class="history-row">
                        <div class="row gap-sm flex-1 min-w-0">
                          ${Components.avatarHtml(p.name, 40, 'primary')}
                          <div class="min-w-0">
                            <strong class="truncate" style="display:block">${Utils.escapeHtml(p.name)}</strong>
                            <p class="muted text-xs truncate">${Utils.escapeHtml(p.section)} · ${Utils.escapeHtml(p.goal)} · 🔥 ${p.streak}d</p>
                          </div>
                        </div>
                        <button type="button" class="btn ${isFriend ? 'btn-ghost' : 'btn-primary'} btn-sm" data-partner-friend="${p.id}">
                          ${isFriend ? '✓ Friend' : '+ Add Partner'}
                        </button>
                      </div>
                    `;
                      })
                      .join('')
                  : '<p class="muted text-sm">No partners match this filter.</p>'
              }
            </div>
          </div>
        `
            : ''
        }

        ${
          commTab === 'rooms'
            ? `
          <div class="card stack">
            <h3 class="card-title">Discussion Rooms</h3>
            <div class="pill-scroll">
              ${rooms
                .map((r) => `<button type="button" class="chip ${roomFilter === r ? 'active' : ''}" data-room-filter="${r}">${r === 'ALL' ? 'All Rooms' : r}</button>`)
                .join('')}
            </div>

            <form id="comm-post-form" class="stack">
              <div class="grid-2">
                <select id="post-room" class="input">
                  ${rooms
                    .filter((r) => r !== 'ALL')
                    .map((r) => `<option value="${r}" ${roomFilter === r ? 'selected' : ''}>${r}</option>`)
                    .join('')}
                </select>
                <button type="submit" class="btn btn-primary btn-sm">Post Message</button>
              </div>
              <textarea id="post-msg" class="input" rows="2" required placeholder="Share a doubt, shortcut, or group invite..."></textarea>
            </form>

            ${
              posts.length
                ? posts
                    .map(
                      (p) => `
                  <div class="vault-card stack" style="gap:6px">
                    <div class="row-between">
                      <div class="row gap-xs">
                        <strong>${Utils.escapeHtml(p.authorName)}</strong>
                        <span class="badge badge-you">${Utils.escapeHtml(p.room)}</span>
                        ${p.reported ? '<span class="badge badge-rejected">Flagged for Review</span>' : ''}
                      </div>
                      <span class="muted text-xs">${Utils.formatDateTime(p.createdAt)}</span>
                    </div>
                    <p class="text-sm">${Utils.escapeHtml(p.message)}</p>
                    <div class="row-between">
                      <button type="button" class="kudos-btn" data-like-post="${p.id}">👍 Helpful (${p.likes || 0})</button>
                      <button type="button" class="link-btn text-xs" style="color:var(--danger)" data-report-post="${p.id}">Report</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : Components.emptyState('Room Quiet', 'Start the conversation by posting a doubt or study tip.', 'bolt')
            }
          </div>
        `
            : ''
        }

        ${
          commTab === 'notes'
            ? `
          <div class="card stack">
            <div class="row-between">
              <div>
                <h3 class="card-title">Shared Revision Notes</h3>
                <p class="muted text-xs">Clone peer summaries to your Revision Vault or share one of yours.</p>
              </div>
              <button type="button" class="link-btn" data-nav="#vault">My Vault →</button>
            </div>

            ${
              myVault.length
                ? `<form id="share-vault-form" class="row gap-xs" style="flex-wrap:wrap">
                    <select id="share-note-select" class="input flex-1">
                      ${myVault.map((v) => `<option value="${v.id}">${Utils.escapeHtml(v.subject)}: ${Utils.escapeHtml(v.title)}</option>`).join('')}
                    </select>
                    <button type="submit" class="btn btn-primary btn-sm">Share to Community</button>
                  </form>`
                : ''
            }

            ${
              sharedNotes.length
                ? sharedNotes
                    .map(
                      (n) => `
                  <div class="vault-card stack" style="gap:6px">
                    <div class="row-between">
                      <span class="pill pill-indigo">${Utils.escapeHtml(n.subject)}</span>
                      <span class="muted text-xs">By ${Utils.escapeHtml(n.authorName)} · ${n.clones || 0} saves</span>
                    </div>
                    <strong>${Utils.escapeHtml(n.title)}</strong>
                    <p class="muted text-xs" style="line-height:1.5">${Utils.escapeHtml(n.note)}</p>
                    <div class="row-between">
                      <button type="button" class="btn btn-primary btn-sm" data-clone-note="${n.id}">Save to My Vault +</button>
                      <button type="button" class="link-btn text-xs" style="color:var(--danger)" data-report-note="${n.id}">Report Note</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : Components.emptyState('No Shared Notes Yet', 'Share a card from your Revision Vault above.', 'star')
            }
          </div>
        `
            : ''
        }

        ${
          commTab === 'feed'
            ? `
          <div class="card stack">
            <h3 class="card-title">Student Achievements Feed</h3>
            <p class="muted text-xs">Celebrate verified streaks, XP milestones &amp; alumni mentors in ${Utils.escapeHtml(lib.shortName)}.</p>
            <div class="list-divide">
              ${achievementsFeed
                .map(
                  (peer) => `
                <div class="history-row">
                  <div class="row gap-sm flex-1 min-w-0">
                    ${Components.avatarHtml(peer.name, 40, 'gold')}
                    <div class="min-w-0">
                      <strong class="truncate" style="display:block">${Utils.escapeHtml(peer.name)}</strong>
                      <p class="muted text-xs">Reached ${peer.streak}d streak · ${peer.quizXP || 0} XP${peer.isAlumni ? ' · 🎓 Alumni Mentor' : ''}</p>
                    </div>
                  </div>
                  <button type="button" class="kudos-btn" data-feed-clap="${peer.id}">👏 Applaud</button>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    container.querySelectorAll('[data-comm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        commTab = btn.dataset.commTab;
        renderCommunity(container);
      });
    });

    container.querySelectorAll('[data-comm-priv]').forEach((cb) => {
      cb.addEventListener('change', () => {
        Store.savePrivacySettings(student.id, { [cb.dataset.commPriv]: cb.checked });
        Utils.showToast('Privacy setting updated ✓');
      });
    });

    container.querySelector('#comm-create-group-toggle')?.addEventListener('click', () => {
      container.querySelector('#comm-group-form')?.classList.toggle('hidden');
    });

    container.querySelector('#comm-group-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#grp-name').value.trim();
      const exam = container.querySelector('#grp-exam').value.trim();
      if (!name) return;
      Store.createStudyGroup(student.id, {
        name,
        exam,
        libraryName: lib.shortName,
        dailyTargetHours: container.querySelector('#grp-hours').value,
      });
      Utils.showToast('Study group created ✓');
      renderCommunity(container);
    });

    container.querySelectorAll('[data-grp-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const joined = Store.toggleGroupMembership(btn.dataset.grpToggle, student.id);
        Utils.showToast(joined ? 'Joined study group ✓' : 'Left study group');
        renderCommunity(container);
      });
    });

    container.querySelectorAll('[data-grp-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.joinGroupFocusSession(btn.dataset.grpFocus);
        Utils.showToast('Joining live group Pomodoro room ✓');
        StudyPass.Router.go('#timer');
      });
    });

    const pBox = container.querySelector('#partner-search-box');
    if (pBox) {
      pBox.addEventListener('input', (e) => {
        partnerQuery = e.target.value;
        renderCommunity(container);
        const ref = container.querySelector('#partner-search-box');
        if (ref) {
          ref.focus();
          ref.setSelectionRange(partnerQuery.length, partnerQuery.length);
        }
      });
    }

    container.querySelector('#partner-section-select')?.addEventListener('change', (e) => {
      partnerSectionFilter = e.target.value;
      renderCommunity(container);
    });

    container.querySelectorAll('[data-partner-friend]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const added = Store.toggleFriend(student.id, btn.dataset.partnerFriend);
        Utils.showToast(added ? 'Partner added to Friends ✓' : 'Removed partner');
        renderCommunity(container);
      });
    });

    container.querySelectorAll('[data-room-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        roomFilter = btn.dataset.roomFilter;
        renderCommunity(container);
      });
    });

    container.querySelector('#comm-post-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const message = container.querySelector('#post-msg').value.trim();
      if (!message) return;
      Store.addCommunityPost(student, {
        room: container.querySelector('#post-room').value,
        message,
      });
      Utils.showToast('Posted to discussion room ✓');
      renderCommunity(container);
    });

    container.querySelectorAll('[data-like-post]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.likeCommunityPost(btn.dataset.likePost);
        renderCommunity(container);
      });
    });

    container.querySelectorAll('[data-report-post]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Components.openConfirm({
          title: 'Report Message?',
          message: 'Flag this post for moderator review?',
          confirmLabel: 'Submit Report',
          danger: true,
          onConfirm: () => {
            Store.reportContent(student.id, {
              targetType: 'post',
              targetId: btn.dataset.reportPost,
              reason: 'User flagged in discussion room',
            });
            Utils.showToast('Report submitted for moderation ✓');
            renderCommunity(container);
          },
        });
      });
    });

    container.querySelector('#share-vault-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = container.querySelector('#share-note-select').value;
      const note = myVault.find((v) => v.id === id);
      if (!note) return;
      Store.shareVaultNoteToCommunity(student, note);
      Utils.showToast('Note shared with study community ✓');
      renderCommunity(container);
    });

    container.querySelectorAll('[data-clone-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.cloneSharedNoteToVault(student.id, btn.dataset.cloneNote);
        Utils.showToast('Saved peer note to your Revision Vault ✓');
        renderCommunity(container);
      });
    });

    container.querySelectorAll('[data-report-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Components.openConfirm({
          title: 'Report Shared Note?',
          message: 'Flag inaccurate or inappropriate study note for review?',
          confirmLabel: 'Submit Report',
          danger: true,
          onConfirm: () => {
            Store.reportContent(student.id, {
              targetType: 'note',
              targetId: btn.dataset.reportNote,
              reason: 'Flagged by student',
            });
            Utils.showToast('Note reported for review ✓');
            renderCommunity(container);
          },
        });
      });
    });

    container.querySelectorAll('[data-feed-clap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = Store.giveKudos(btn.dataset.feedClap, 'clap');
        if (res && res.ok) {
          Utils.showToast(`Applauded ${res.student.name.split(' ')[0]} 👏`);
        } else if (res && res.reason) {
          Utils.showToast(res.reason);
        }
      });
    });
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderCommunity = renderCommunity;
})(window);

