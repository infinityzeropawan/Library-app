(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  let activeQrScanner = null;
  let scanTab = 'qr';
  let selectedSlot = StudyPass.CONFIG.TIME_SLOTS[0];
  let selectedSeat = '';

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

  function setScanTab(tab) {
    scanTab = tab === 'seats' ? 'seats' : 'qr';
  }

  function renderScan(container) {
    const { Store, Utils, Components, CONFIG } = StudyPass;
    const student = Store.getCurrentStudent();
    const lib = Store.getCurrentLibrary();

    if (!student) {
      container.innerHTML = Components.emptyState('No Student Profile', 'Sign in or register to scan attendance.', 'qr');
      return;
    }

    const openVisit = Store.getOpenAttendance(student.id);
    const history = Store.getAttendance().filter((a) => a.studentId === student.id);
    const pendingSyncCount = history.filter((a) => a.pendingSync).length;
    const bookings = Store.getSeatBookings(lib.id);
    const myBooking = bookings.find((b) => b.studentId === student.id);
    const freeSeats = Math.max(0, (lib.totalSeats || 40) - (lib.occupiedSeats || 0));

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">${Utils.escapeHtml(lib.shortName)} Pass</h1>
            <p class="muted text-sm">${Utils.escapeHtml(lib.city)} · ${Utils.escapeHtml(lib.timings)}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="scan-lib-info-btn">Info</button>
        </div>

        <div class="segmented">
          <button type="button" class="seg-btn ${scanTab === 'qr' ? 'active' : ''}" data-scan-tab="qr">QR Check-In</button>
          <button type="button" class="seg-btn ${scanTab === 'seats' ? 'active' : ''}" data-scan-tab="seats">Book Seat (${freeSeats} free)</button>
        </div>

        ${
          scanTab === 'seats'
            ? `
            <div class="card stack">
              <div class="row-between">
                <div>
                  <h3 class="card-title">Live Reading Room Map</h3>
                  <p class="muted text-xs">${lib.occupiedSeats}/${lib.totalSeats} occupied · Noise: <strong>${Utils.escapeHtml(lib.crowdLevel)}</strong></p>
                </div>
                <span class="badge ${lib.crowdLevel === 'Quiet' ? 'badge-approved' : lib.crowdLevel === 'Busy' ? 'badge-rejected' : 'badge-pending'}">${Utils.escapeHtml(lib.crowdLevel)}</span>
              </div>

              ${
                myBooking
                  ? `<div class="card card-success-soft row-between">
                      <div>
                        <strong>Reserved Seat: ${Utils.escapeHtml(myBooking.seatId)}</strong>
                        <p class="text-xs muted">${Utils.escapeHtml(myBooking.slot)}</p>
                      </div>
                      <span class="badge badge-approved">Confirmed</span>
                    </div>`
                  : ''
              }

              <div class="field">
                <label for="seat-slot-select">Choose Time Slot</label>
                <select id="seat-slot-select" class="input">
                  ${CONFIG.TIME_SLOTS.map(
                    (slot) => `<option value="${Utils.escapeHtml(slot)}" ${selectedSlot === slot ? 'selected' : ''}>${Utils.escapeHtml(slot)}</option>`
                  ).join('')}
                </select>
              </div>

              <div>
                <p class="text-xs muted mb-sm">Tap an available desk to reserve:</p>
                <div class="seat-grid">
                  ${CONFIG.SEAT_IDS.map((seatId) => {
                    const takenByOther = bookings.some(
                      (b) => b.seatId === seatId && b.slot === selectedSlot && b.studentId !== student.id
                    );
                    const isMine = myBooking && myBooking.seatId === seatId && myBooking.slot === selectedSlot;
                    const isSelected = selectedSeat === seatId;
                    let cls = 'seat-chip';
                    if (takenByOther) cls += ' is-taken';
                    else if (isMine) cls += ' is-mine';
                    else if (isSelected) cls += ' is-selected';
                    return `<button type="button" class="${cls}" data-pick-seat="${seatId}" ${takenByOther ? 'disabled' : ''}>${seatId}</button>`;
                  }).join('')}
                </div>
              </div>

              <button type="button" class="btn btn-primary btn-full" id="confirm-seat-btn" ${selectedSeat ? '' : 'disabled'}>
                ${selectedSeat ? `Confirm Seat ${selectedSeat}` : 'Select a Seat Above'}
              </button>
            </div>
          `
            : student.status !== 'approved'
            ? `
            <div class="card card-warning stack">
              <h3>Verification Required</h3>
              <p class="text-sm">Your membership at ${Utils.escapeHtml(lib.name)} is <strong>${Utils.escapeHtml(student.status)}</strong>.</p>
              <button type="button" class="btn btn-primary btn-sm" data-nav="#register">View / Verify Membership</button>
            </div>
          `
            : openVisit
            ? `
            <div class="card card-success-soft stack" style="text-align:center;align-items:center">
              <div class="check-hero">${Components.iconSvg('check', 34)}</div>
              <h2>Checked in at ${Utils.formatClock(openVisit.checkIn)}</h2>
              <p class="muted text-sm">${Utils.escapeHtml(lib.shortName)} · Seat ${Utils.escapeHtml(student.seat)} · +10m bonus</p>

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
      </div>
    `;

    container.querySelector('#scan-lib-info-btn').addEventListener('click', () => {
      Components.openLibraryInfoModal();
    });

    container.querySelectorAll('[data-scan-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopCameraScanner();
        scanTab = btn.dataset.scanTab;
        renderScan(container);
      });
    });

    const slotSel = container.querySelector('#seat-slot-select');
    if (slotSel) {
      slotSel.addEventListener('change', (e) => {
        selectedSlot = e.target.value;
        selectedSeat = '';
        renderScan(container);
      });
    }

    container.querySelectorAll('[data-pick-seat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSeat = btn.dataset.pickSeat;
        renderScan(container);
      });
    });

    const confirmSeatBtn = container.querySelector('#confirm-seat-btn');
    if (confirmSeatBtn) {
      confirmSeatBtn.addEventListener('click', () => {
        const res = Store.bookSeat(student.id, selectedSeat, selectedSlot);
        if (!res.ok) {
          Utils.showToast(res.reason, 'error');
          return;
        }
        Utils.showToast(`Seat ${selectedSeat} booked at ${lib.shortName} ✓`);
        selectedSeat = '';
        renderScan(container);
      });
    }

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

    const checkoutBtn = container.querySelector('#scan-checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        const updated = Store.checkOut(student.id);
        if (updated) {
          Utils.showToast(`Checked out (${Utils.formatDuration(updated.minutes)}) ✓`);
        }
        renderScan(container);
      });
    }

    const syncBtn = container.querySelector('#sync-offline-btn');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        const count = Store.syncPendingAttendance(student.id);
        Utils.showToast(`Synced ${count} attendance record(s) ✓`);
        renderScan(container);
      });
    }

    const demoBtn = container.querySelector('#demo-scan-btn');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        const activeQr = Store.getActiveQr();
        handleTokenSubmission(JSON.stringify(activeQr));
      });
    }

    const manualBtn = container.querySelector('#manual-scan-submit');
    if (manualBtn) {
      manualBtn.addEventListener('click', () => {
        const val = container.querySelector('#manual-qr-input').value.trim();
        handleTokenSubmission(val);
      });
    }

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
  StudyPass.Features.setScanTab = setScanTab;
})(window);
