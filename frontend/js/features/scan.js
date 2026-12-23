(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let activeQrScanner = null;
  let activeTab = 'pass'; // 'pass' | 'membership' | 'tickets'

  async function stopCameraScanner() {
    if (activeQrScanner) {
      try {
        if (activeQrScanner.isScanning) {
          await activeQrScanner.stop();
        }
        await activeQrScanner.clear();
      } catch (_err) {
        // Ignore cleanup failures
      }
      activeQrScanner = null;
    }
  }

  function openReceiptModal(receipt, student, lib) {
    const { Utils } = StudyPass;
    const old = global.document.getElementById('sp-modal-backdrop');
    if (old) old.remove();

    const backdrop = global.document.createElement('div');
    backdrop.id = 'sp-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card modal-sheet" role="dialog" aria-modal="true" style="max-width:460px">
        <div class="resume-sheet print-area">
          <div class="resume-sheet-header row-between">
            <div>
              <h2>${Utils.escapeHtml(lib.name)}</h2>
              <p style="font-size:12px;color:#4B5563">${Utils.escapeHtml(lib.city)} · Payment Receipt #${Utils.escapeHtml(receipt.id.toUpperCase())}</p>
            </div>
            <span class="badge badge-approved">${Utils.escapeHtml(receipt.status)}</span>
          </div>
          <div class="stack" style="gap:6px;font-size:13px">
            <div class="row-between"><span style="color:#6B7280">Member Name</span><strong>${Utils.escapeHtml(student.name)}</strong></div>
            <div class="row-between"><span style="color:#6B7280">Roll / Reg ID</span><strong>${Utils.escapeHtml(student.rollNo)} (${Utils.escapeHtml(student.regId)})</strong></div>
            <div class="row-between"><span style="color:#6B7280">Allotted Seat &amp; Shift</span><strong>${Utils.escapeHtml(student.seat || 'Pending')} · ${Utils.escapeHtml(student.shift || 'Full Day')}</strong></div>
            <div class="row-between"><span style="color:#6B7280">Billing Month</span><strong>${Utils.escapeHtml(receipt.month)}</strong></div>
            <div class="row-between"><span style="color:#6B7280">Plan</span><strong>${Utils.escapeHtml(receipt.plan)}</strong></div>
            <div class="row-between" style="border-top:1px solid #E5E7EB;padding-top:8px;margin-top:4px">
              <strong>Total Paid</strong>
              <strong style="font-size:16px;color:#16A34A">${Utils.escapeHtml(receipt.amount)}</strong>
            </div>
          </div>
        </div>
        <div class="modal-actions no-print">
          <button type="button" class="btn btn-ghost btn-sm" id="receipt-close-btn">Close</button>
          <button type="button" class="btn btn-primary btn-sm" id="receipt-print-btn">Download / Print PDF</button>
        </div>
      </div>
    `;
    global.document.body.appendChild(backdrop);
    backdrop.querySelector('#receipt-close-btn').addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#receipt-print-btn').addEventListener('click', () => {
      Utils.showToast('Choose "Save as PDF" to download receipt ✓');
      if (typeof global.print === 'function') global.print();
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
  }

  function renderScan(container) {
    const { Store, Utils, Components } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Profile', 'Sign in or register to scan attendance.', 'qr');
      return;
    }

    const openVisit = Store.getOpenAttendance(student.id);
    const history = Store.getAttendance().filter((a) => a.studentId === student.id);
    const pendingSyncCount = history.filter((a) => a.pendingSync).length;
    const receipts = Store.getReceipts(student.id);
    const tickets = Store.getFeedback(student.id);
    const freeSeats = Math.max(0, (lib.totalSeats || 40) - (lib.occupiedSeats || 0));
    const occupancyPct = Math.min(100, Math.round(((lib.occupiedSeats || 0) / Math.max(1, lib.totalSeats || 40)) * 100));
    const planDaysLeft = student.planDaysLeft ?? 18;

    container.innerHTML = `
      <div class="stack">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h1 class="page-title">${Utils.escapeHtml(lib.shortName)} Library</h1>
            <p class="muted text-sm">${Utils.escapeHtml(lib.city)} · ${Utils.escapeHtml(lib.timings)}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="scan-lib-info-btn">Library Info</button>
        </div>

        <!-- Manager-Allotted Seat & Live Hall Availability (Read-only for student) -->
        <div class="card stack" style="gap:10px">
          <div class="row-between">
            <div class="row gap-sm">
              <span class="quick-icon tone-indigo">${Components.iconSvg('seat', 18)}</span>
              <div>
                <div class="row gap-xs" style="flex-wrap:wrap">
                  <strong>Allotted Seat: ${Utils.escapeHtml(student.seat || 'Pending')}</strong>
                  <span class="badge badge-you">${Utils.escapeHtml(student.shift || 'Full Day')}</span>
                </div>
                <p class="muted text-xs mt-xs">Manager-allotted desk · Live Occupancy: ${freeSeats}/${lib.totalSeats} seats open (${Utils.escapeHtml(lib.crowdLevel)})</p>
              </div>
            </div>
            ${Components.statusBadge(student.status)}
          </div>
          <div class="progress-track" style="height:6px">
            <div class="progress-fill" style="width:${occupancyPct}%"></div>
          </div>
        </div>

        <div class="segmented" style="grid-template-columns:repeat(3,1fr)" role="tablist">
          <button type="button" class="seg-btn ${activeTab === 'pass' ? 'active' : ''}" data-scan-tab="pass">QR Attendance</button>
          <button type="button" class="seg-btn ${activeTab === 'membership' ? 'active' : ''}" data-scan-tab="membership">Membership &amp; Fees</button>
          <button type="button" class="seg-btn ${activeTab === 'tickets' ? 'active' : ''}" data-scan-tab="tickets">Help &amp; Tickets (${tickets.length})</button>
        </div>

        ${
          activeTab === 'pass'
            ? `
          ${
            student.status !== 'approved'
              ? `
              <div class="card card-warning stack">
                <h3>Verification Required</h3>
                <p class="text-sm">Your membership at ${Utils.escapeHtml(lib.name)} is <strong>${Utils.escapeHtml(student.status)}</strong>. Seat allotment &amp; QR check-in unlock once verified at the desk.</p>
                <button type="button" class="btn btn-primary btn-sm" data-nav="#register">View Membership Request</button>
              </div>
            `
              : openVisit
              ? `
              <div class="card card-success-soft stack" style="text-align:center;align-items:center">
                <div class="check-hero">${Components.iconSvg('check', 34)}</div>
                <h2>Checked in at ${Utils.formatClock(openVisit.checkIn)}</h2>
                <p class="muted text-sm">${Utils.escapeHtml(lib.shortName)} · Allotted Seat ${Utils.escapeHtml(student.seat)} · +10m bonus</p>

                <div class="wifi-box">
                  <div class="row gap-xs" style="justify-content:center">
                    ${Components.iconSvg('wifi', 16)}
                    <strong>Member Wi-Fi Unlocked</strong>
                  </div>
                  <p class="text-xs muted mt-xs">SSID: <strong>${Utils.escapeHtml(lib.wifiSsid)}</strong> · Pass: <strong>${Utils.escapeHtml(lib.wifiPass)}</strong></p>
                </div>

                <button type="button" class="btn btn-danger btn-full mt-sm" id="scan-checkout-btn">Check Out Now</button>
              </div>
            `
              : `
              <div class="card stack">
                <div class="scanner-box">
                  <div id="qr-reader" class="qr-reader-mount"></div>
                  <div id="qr-scanner-placeholder" class="scanner-idle">
                    <div class="scanner-reticle">
                      <span class="corner tl"></span><span class="corner tr"></span>
                      <span class="corner bl"></span><span class="corner br"></span>
                      <div class="scan-laser"></div>
                      ${Components.iconSvg('qr', 64)}
                    </div>
                    <p class="muted text-xs mt-sm">Scan the ${Utils.escapeHtml(lib.shortName)} gate QR to mark attendance</p>
                  </div>
                </div>

                <div id="scan-feedback" class="hidden"></div>

                <div class="grid-2">
                  <button type="button" class="btn btn-primary" id="start-camera-btn">
                    ${Components.iconSvg('qr', 17)} Scan Library QR
                  </button>
                  <button type="button" class="btn btn-amber" id="demo-scan-btn">
                    Use Live Desk QR
                  </button>
                </div>

                <details class="manual-token-box">
                  <summary class="text-xs muted">Or paste QR JSON token manually / test offline queue</summary>
                  <div class="stack mt-sm">
                    <textarea id="manual-qr-input" class="input" rows="2" placeholder='{"libraryId":"${lib.id}","token":"...","expiresAt":...}'></textarea>
                    <button type="button" class="btn btn-ghost btn-sm" id="manual-scan-submit">Validate Token</button>
                  </div>
                </details>
              </div>
            `
          }

          ${
            pendingSyncCount > 0
              ? `
              <div class="card card-warning row-between">
                <div>
                  <strong>${pendingSyncCount} offline scan pending sync</strong>
                  <p class="muted text-xs">Stored locally until synced with library server.</p>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="sync-offline-btn">Sync Now</button>
              </div>
            `
              : ''
          }

          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Attendance History</h3>
              <span class="muted text-xs">${history.length} visits</span>
            </div>
            ${
              history.length
                ? `<div class="list-divide">
                    ${history
                      .map(
                        (item) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.formatDateTime(item.checkIn)}</strong>
                          <p class="muted text-xs">
                            In: ${Utils.formatClock(item.checkIn)}
                            ${item.checkOut ? ` · Out: ${Utils.formatClock(item.checkOut)}` : ' · Active session'}
                          </p>
                        </div>
                        <div style="text-align:right">
                          <strong>${item.checkOut ? Utils.formatDuration(item.minutes) : 'Active'}</strong>
                          <div>
                            ${
                              item.pendingSync
                                ? '<span class="badge badge-pending">Pending sync</span>'
                                : '<span class="badge badge-approved">Verified</span>'
                            }
                          </div>
                        </div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : Components.emptyState('No Visits Yet', 'Scan the library gate QR when you arrive to log attendance.', 'qr')
            }
          </div>
        `
            : ''
        }

        ${
          activeTab === 'membership'
            ? `
          ${
            planDaysLeft <= 20
              ? `<div class="banner-urgent" role="status">
                  <strong>Membership Renewal Notice:</strong> Your ${Utils.escapeHtml(student.planName || 'Monthly Pro')} expires in ${planDaysLeft} days. Renew at your ${Utils.escapeHtml(lib.shortName)} desk to retain seat ${Utils.escapeHtml(student.seat)}.
                </div>`
              : ''
          }

          <div class="card stack">
            <div class="row-between">
              <div>
                <span class="muted text-xs">Active Library Plan</span>
                <h3 class="mt-xs">${Utils.escapeHtml(student.planName || 'Monthly Pro + 5G Wi-Fi')}</h3>
                <p class="muted text-xs mt-xs">${planDaysLeft} days remaining · Allotted Seat ${Utils.escapeHtml(student.seat)} (${Utils.escapeHtml(student.shift)})</p>
              </div>
              <span class="badge badge-approved">${Utils.escapeHtml(student.status)}</span>
            </div>
            <div class="list-divide mt-xs">
              <div class="history-row">
                <span class="muted text-xs">Registration ID</span>
                <strong class="text-xs">${Utils.escapeHtml(student.regId)}</strong>
              </div>
              <div class="history-row">
                <span class="muted text-xs">Library Wi-Fi</span>
                <strong class="text-xs">${Utils.escapeHtml(lib.wifiSsid)}</strong>
              </div>
            </div>
          </div>

          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Payment History &amp; Receipts</h3>
              <span class="muted text-xs">${receipts.length} receipts</span>
            </div>
            ${
              receipts.length
                ? `<div class="list-divide">
                    ${receipts
                      .map(
                        (r) => `
                      <div class="history-row">
                        <div>
                          <strong>${Utils.escapeHtml(r.month)}</strong>
                          <p class="muted text-xs">${Utils.escapeHtml(r.plan)} · ${Utils.escapeHtml(r.amount)}</p>
                        </div>
                        <div class="row gap-xs">
                          <span class="badge badge-approved">${Utils.escapeHtml(r.status)}</span>
                          <button type="button" class="btn btn-ghost btn-sm" data-open-receipt="${r.id}">Receipt PDF</button>
                        </div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : Components.emptyState('No Receipts Yet', 'Fee receipts appear here once processed by the desk.', 'qr')
            }
          </div>
        `
            : ''
        }

        ${
          activeTab === 'tickets'
            ? `
          <form id="scan-ticket-form" class="card stack">
            <h3 class="card-title">Report Issue or Complaint</h3>
            <p class="muted text-xs">Logged directly to ${Utils.escapeHtml(lib.shortName)} support desk for fast resolution.</p>
            <select id="st-category" class="input">
              <option value="Wi-Fi / Power">Wi-Fi / Power</option>
              <option value="Seat / AC / Lighting">Seat / AC / Lighting</option>
              <option value="Lost & Found">Lost &amp; Found</option>
              <option value="Membership / Fee">Membership / Fee</option>
              <option value="Suggestion">Suggestion</option>
            </select>
            <textarea id="st-msg" class="input" rows="3" placeholder="Describe seat, issue, or item clearly..." required></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Submit Support Ticket</button>
          </form>

          <div class="card stack">
            <div class="row-between">
              <h3 class="card-title">Your Support Tickets</h3>
              <span class="muted text-xs">${tickets.length} submitted</span>
            </div>
            ${
              tickets.length
                ? `<div class="list-divide">
                    ${tickets
                      .map(
                        (t) => `
                      <div class="history-row">
                        <div class="flex-1">
                          <strong>${Utils.escapeHtml(t.category)}</strong>
                          <p class="muted text-xs mt-xs">${Utils.escapeHtml(t.message)}</p>
                          <p class="muted" style="font-size:11px">${Utils.formatDateTime(t.createdAt)}</p>
                        </div>
                        <span class="badge ${t.status === 'resolved' ? 'badge-approved' : 'badge-pending'}">${Utils.escapeHtml(t.status || 'open')}</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : Components.emptyState('No Support Tickets', 'Need help with Wi-Fi, AC, or seat maintenance? Raise a ticket above.', 'bell')
            }
          </div>
        `
            : ''
        }
      </div>
    `;

    container.querySelector('#scan-lib-info-btn')?.addEventListener('click', () => {
      Components.openLibraryInfoModal();
    });

    container.querySelectorAll('[data-scan-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.scanTab;
        renderScan(container);
      });
    });

    container.querySelectorAll('[data-open-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = receipts.find((r) => r.id === btn.dataset.openReceipt);
        if (rec) openReceiptModal(rec, student, lib);
      });
    });

    container.querySelector('#scan-ticket-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = container.querySelector('#st-msg').value.trim();
      if (!msg) return;
      Store.submitFeedback(student.id, {
        category: container.querySelector('#st-category').value,
        message: msg,
      });
      Utils.showToast('Support ticket created ✓');
      renderScan(container);
    });

    const handleTokenSubmission = async (rawToken) => {
      await stopCameraScanner();
      const res = Store.validateAndCheckIn(student.id, rawToken);
      const feedback = container.querySelector('#scan-feedback');
      if (res.ok) {
        Utils.showToast(`Checked in at ${Utils.formatClock(res.record.checkIn)} ✓`);
        renderScan(container);
        return;
      }

      if (feedback) {
        feedback.className = 'card card-warning stack';
        feedback.innerHTML = `
          <strong>Check-in not verified</strong>
          <p class="text-xs">${Utils.escapeHtml(res.reason)}</p>
          ${
            res.queueable
              ? '<button type="button" class="btn btn-ghost btn-sm" id="queue-offline-btn">Save to Offline Queue (Pending Sync)</button>'
              : ''
          }
        `;
        const queueBtn = feedback.querySelector('#queue-offline-btn');
        if (queueBtn) {
          queueBtn.addEventListener('click', () => {
            Store.queueOfflineCheckIn(student.id, res.reason);
            Utils.showToast('Saved offline as pending sync', 'warning');
            renderScan(container);
          });
        }
      }
      Utils.showToast(res.reason, 'error');
    };

    container.querySelector('#scan-checkout-btn')?.addEventListener('click', () => {
      const updated = Store.checkOut(student.id);
      if (updated) {
        Utils.showToast(`Checked out (${Utils.formatDuration(updated.minutes)}) ✓`);
      }
      renderScan(container);
    });

    container.querySelector('#sync-offline-btn')?.addEventListener('click', () => {
      const count = Store.syncPendingAttendance(student.id);
      Utils.showToast(`Synced ${count} attendance record(s) ✓`);
      renderScan(container);
    });

    container.querySelector('#demo-scan-btn')?.addEventListener('click', () => {
      const activeQr = Store.getActiveQr();
      handleTokenSubmission(JSON.stringify(activeQr));
    });

    container.querySelector('#manual-scan-submit')?.addEventListener('click', () => {
      const val = container.querySelector('#manual-qr-input').value.trim();
      handleTokenSubmission(val);
    });

    const camBtn = container.querySelector('#start-camera-btn');
    if (camBtn) {
      camBtn.addEventListener('click', async () => {
        const placeholder = container.querySelector('#qr-scanner-placeholder');
        const feedback = container.querySelector('#scan-feedback');
        if (!global.Html5Qrcode) {
          if (feedback) {
            feedback.className = 'card card-warning';
            feedback.innerHTML =
              '<p class="text-xs">Camera QR library unavailable offline. Tap <strong>Use Live Desk QR</strong> or paste token below.</p>';
          }
          return;
        }
        try {
          if (placeholder) placeholder.classList.add('hidden');
          activeQrScanner = new global.Html5Qrcode('qr-reader');
          await activeQrScanner.start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            (decodedText) => {
              handleTokenSubmission(decodedText);
            }
          );
        } catch (_err) {
          if (placeholder) placeholder.classList.remove('hidden');
          if (feedback) {
            feedback.className = 'card card-warning';
            feedback.innerHTML =
              '<p class="text-xs">Camera permission blocked or unavailable on this device. Tap <strong>Use Live Desk QR</strong> to test check-in.</p>';
          }
        }
      });
    }
  }

  StudyPass.Features = StudyPass.Features || {};
  StudyPass.Features.renderScan = renderScan;
  StudyPass.Features.stopScanCamera = stopCameraScanner;
  StudyPass.Features.openReceiptModal = openReceiptModal;
})(window);
