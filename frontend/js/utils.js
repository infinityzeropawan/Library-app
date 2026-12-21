(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function daysLeft(dateStr) {
    if (!dateStr) return null;
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400000));
  }

  function formatDuration(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  function formatClock(isoOrDate) {
    const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    const time = formatClock(d);
    if (sameDay(d, today)) return `Today, ${time}`;
    if (sameDay(d, yesterday)) return `Yesterday, ${time}`;
    const datePart = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${datePart}, ${time}`;
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function getInitials(name) {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return '?';
    return parts
      .map((p) => p[0].toUpperCase())
      .join('')
      .slice(0, 2);
  }

  function isSameLocalDay(iso, ref = new Date()) {
    const d = new Date(iso);
    return (
      d.getFullYear() === ref.getFullYear() &&
      d.getMonth() === ref.getMonth() &&
      d.getDate() === ref.getDate()
    );
  }

  function isWithinDays(iso, days) {
    const ms = days * 86400000;
    return Date.now() - new Date(iso).getTime() <= ms;
  }

  function getTodayStudyMinutes(studentId, sessions) {
    return sessions
      .filter((s) => s.studentId === studentId && s.type === 'focus' && isSameLocalDay(s.endedAt || s.startedAt))
      .reduce((sum, s) => sum + (s.minutes || 0), 0);
  }

  function getWeeklyStudyMinutes(studentId, sessions) {
    return sessions
      .filter((s) => s.studentId === studentId && s.type === 'focus' && isWithinDays(s.endedAt || s.startedAt, 7))
      .reduce((sum, s) => sum + (s.minutes || 0), 0);
  }

  function getLast7DaysStudy(studentId, sessions) {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const ref = new Date(now);
      ref.setDate(now.getDate() - i);
      const label = ref.toLocaleDateString([], { weekday: 'short' }).slice(0, 2);
      const mins = sessions
        .filter((s) => s.studentId === studentId && s.type === 'focus' && isSameLocalDay(s.endedAt || s.startedAt, ref))
        .reduce((sum, s) => sum + (s.minutes || 0), 0);
      days.push({ label, value: mins, display: mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`, isToday: i === 0 });
    }
    return days;
  }

  function getSubjectBreakdown(studentId, sessions) {
    const map = {};
    sessions
      .filter((s) => s.studentId === studentId && s.type === 'focus')
      .forEach((s) => {
        const sub = s.subject || 'General Study';
        map[sub] = (map[sub] || 0) + (s.minutes || 0);
      });
    return Object.entries(map)
      .map(([subject, minutes]) => ({ subject, minutes }))
      .sort((a, b) => b.minutes - a.minutes);
  }

  function computeStudentRankMetrics(student, attendanceList, sessionsList, timeframe) {
    const bonusPerVisit = StudyPass.CONFIG.ATTENDANCE_BONUS_MINUTES;
    const days = timeframe === 'week' ? 7 : timeframe === 'month' ? 30 : null;

    const verifiedVisits = attendanceList.filter((a) => {
      if (a.studentId !== student.id || !a.verified) return false;
      return days ? isWithinDays(a.checkIn, days) : true;
    }).length;

    const recentSessionMins = sessionsList
      .filter((s) => {
        if (s.studentId !== student.id || s.type !== 'focus') return false;
        return days ? isWithinDays(s.endedAt || s.startedAt, days) : true;
      })
      .reduce((sum, s) => sum + (s.minutes || 0), 0);

    const baseFactor = timeframe === 'week' ? 0.22 : timeframe === 'month' ? 0.55 : 1;
    const studyMinutes = Math.round((student.totalMinutes || 0) * baseFactor) + (days ? recentSessionMins : 0);
    const bonusMinutes = verifiedVisits * bonusPerVisit;

    return {
      studyMinutes,
      verifiedVisits,
      bonusMinutes,
      scoreMinutes: studyMinutes + bonusMinutes,
    };
  }

  function isAnnouncementForStudent(announcement, student) {
    if (!announcement) return false;
    if (announcement.libraryId && announcement.libraryId !== 'ALL' && student && announcement.libraryId !== student.libraryId) {
      return false;
    }
    if (announcement.audience === 'All') return true;
    if (!student) return false;
    return announcement.audience === student.section || announcement.audience === student.year;
  }

  function getUnreadAnnouncements(announcements, student) {
    if (!student) return [];
    return announcements.filter(
      (a) => isAnnouncementForStudent(a, student) && !(a.readBy || []).includes(student.id)
    );
  }

  function showToast(message, variant = 'success') {
    const container = global.document.getElementById('toast-container');
    if (!container) return;
    const el = global.document.createElement('div');
    el.className = `toast toast-${variant}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    container.appendChild(el);
    global.setTimeout(() => {
      el.classList.add('toast-hide');
      global.setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function renderSparklineSvg(scores) {
    if (!scores || scores.length < 2) return '';
    const w = 240;
    const h = 58;
    const pad = 6;
    const max = Math.max(100, ...scores);
    const min = Math.min(0, ...scores);
    const span = Math.max(1, max - min);
    const pts = scores
      .map((val, i) => {
        const x = pad + (i / (scores.length - 1)) * (w - pad * 2);
        const y = h - pad - ((val - min) / span) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return `
      <svg viewBox="0 0 ${w} ${h}" class="sparkline-svg" aria-hidden="true">
        <polyline fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
      </svg>
    `;
  }

  // Pure Web Audio API ambient study noise synthesizer (zero external audio files needed)
  const AmbientAudio = {
    ctx: null,
    node: null,
    gain: null,
    currentKey: 'off',

    stop() {
      try {
        if (this.node) {
          this.node.stop();
          this.node.disconnect();
        }
        if (this.gain) this.gain.disconnect();
      } catch (_e) {
        // Ignore
      }
      this.node = null;
      this.gain = null;
      this.currentKey = 'off';
    },

    play(modeKey) {
      if (!modeKey || modeKey === 'off') {
        this.stop();
        return;
      }
      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.stop();
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const bufferSize = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;

        for (let i = 0; i < bufferSize; i += 1) {
          const white = Math.random() * 2 - 1;
          if (modeKey === 'brown') {
            lastOut = (lastOut + 0.02 * white) / 1.02;
            output[i] = lastOut * 3.0;
          } else if (modeKey === 'rain') {
            lastOut = (lastOut + 0.06 * white) / 1.06;
            output[i] = lastOut * 1.9 + white * 0.08;
          } else {
            output[i] = white * 0.25;
          }
        }

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 0.08;
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);

        this.node = source;
        this.gain = gainNode;
        this.currentKey = modeKey;
      } catch (_err) {
        // Ignore Web Audio errors on restricted browsers
      }
    },
  };

  function drawQrFallbackCanvas(canvas, payloadText) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cells = 21;
    const cell = Math.floor(size / cells);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#0F172A';

    const drawFinder = (gx, gy) => {
      ctx.fillRect(gx * cell, gy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect((gx + 1) * cell, (gy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect((gx + 2) * cell, (gy + 2) * cell, 3 * cell, 3 * cell);
    };
    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    let hash = 2166136261;
    for (let i = 0; i < payloadText.length; i += 1) {
      hash ^= payloadText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < cells; r += 1) {
      for (let c = 0; c < cells; c += 1) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= cells - 8) || (r >= cells - 8 && c < 8);
        if (inFinder) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 0) % 2 === 0) {
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }
  }

  function playQuizTone(isCorrect) {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = isCorrect ? 660 : 240;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch (_err) {
      // Ignore audio errors
    }
  }

  StudyPass.Utils = {
    escapeHtml,
    daysLeft,
    formatDuration,
    formatClock,
    formatDateTime,
    getGreeting,
    getInitials,
    isSameLocalDay,
    isWithinDays,
    getTodayStudyMinutes,
    getWeeklyStudyMinutes,
    getLast7DaysStudy,
    getSubjectBreakdown,
    computeStudentRankMetrics,
    isAnnouncementForStudent,
    getUnreadAnnouncements,
    showToast,
    renderSparklineSvg,
    AmbientAudio,
    drawQrFallbackCanvas,
    playQuizTone,
  };
})(window);
