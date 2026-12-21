(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  const KEYS = {
    LIBRARIES: 'sp_libraries',
    STUDENTS: 'sp_students',
    ATTENDANCE: 'sp_attendance',
    SESSIONS: 'sp_sessions',
    ANNOUNCEMENTS: 'sp_announcements',
    QUIZ_RESULTS: 'sp_quizResults',
    CURRENT_USER: 'sp_currentUser',
    SEED_VERSION: 'sp_seed_version',
    THEME: 'sp_theme',
    GOALS: 'sp_goals',
    VAULT: 'sp_vault',
    MOCK_TESTS: 'sp_mockTests',
    TIMER_STATE: 'sp_timer_state',
    ACTIVE_QR: 'sp_active_qr',
    BOOKINGS: 'sp_seatBookings',
    FEEDBACK: 'sp_feedback',
    RECEIPTS: 'sp_receipts',
    AUTH_LOGGED_IN: 'sp_loggedIn',
    SOUND_PREF: 'sp_ambientSound',
    RESEARCH_PAPERS: 'sp_researchPapers',
    CAREER_GOALS: 'sp_careerGoals',
    INTERNSHIPS: 'sp_internships',
    RESUME_ITEMS: 'sp_resumeItems',
    DAILY_CHECKINS: 'sp_dailyCheckins',
    STREAK_FREEZES: 'sp_streakFreezes',
    ACHIEVEMENT_CTX: 'sp_achievementCtx',
  };

  function readJSON(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function yesterdayKey() {
    const dt = new Date();
    dt.setDate(dt.getDate() - 1);
    return todayKey(dt);
  }

  function generateQrToken(libraryId) {
    const issuedAt = Date.now();
    const expiresAt = issuedAt + StudyPass.CONFIG.QR_VALID_WINDOW_MS;
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    return {
      libraryId: libraryId || StudyPass.LIBRARIES[0].id,
      token: `SP-${issuedAt.toString(36).toUpperCase()}-${rand}`,
      issuedAt,
      expiresAt,
    };
  }

  const Store = {
    KEYS,

    init(forceReset = false) {
      const seededVersion = Number(global.localStorage.getItem(KEYS.SEED_VERSION) || 0);
      const hasStudents = global.localStorage.getItem(KEYS.STUDENTS) !== null;

      if (forceReset || !hasStudents || seededVersion < StudyPass.CONFIG.SEED_VERSION) {
        const seed = StudyPass.buildSeedData();
        writeJSON(KEYS.LIBRARIES, seed.libraries);
        writeJSON(KEYS.STUDENTS, seed.students);
        writeJSON(KEYS.ATTENDANCE, seed.attendance);
        writeJSON(KEYS.SESSIONS, seed.sessions);
        writeJSON(KEYS.ANNOUNCEMENTS, seed.announcements);
        writeJSON(KEYS.QUIZ_RESULTS, seed.quizResults);
        writeJSON(KEYS.GOALS, seed.goals);
        writeJSON(KEYS.VAULT, seed.vault);
        writeJSON(KEYS.MOCK_TESTS, seed.mockTests);
        writeJSON(KEYS.BOOKINGS, seed.seatBookings);
        writeJSON(KEYS.FEEDBACK, seed.feedback);
        writeJSON(KEYS.RECEIPTS, seed.receipts);
        global.localStorage.setItem(KEYS.CURRENT_USER, seed.currentUser);
        global.localStorage.setItem(KEYS.AUTH_LOGGED_IN, 'false');
        if (!global.localStorage.getItem(KEYS.THEME)) {
          global.localStorage.setItem(KEYS.THEME, 'dark');
        }
        global.localStorage.setItem(KEYS.SEED_VERSION, String(StudyPass.CONFIG.SEED_VERSION));
        global.localStorage.removeItem(KEYS.TIMER_STATE);
        writeJSON(KEYS.ACTIVE_QR, generateQrToken(seed.libraries[0].id));
      }

      if (!readJSON(KEYS.ACTIVE_QR, null)) {
        writeJSON(KEYS.ACTIVE_QR, generateQrToken(StudyPass.LIBRARIES[0].id));
      }
    },

    resetDemoData() {
      this.init(true);
    },

    isLoggedIn() {
      return global.localStorage.getItem(KEYS.AUTH_LOGGED_IN) === 'true';
    },

    setLoggedIn(val) {
      global.localStorage.setItem(KEYS.AUTH_LOGGED_IN, val ? 'true' : 'false');
    },

    getTheme() {
      return global.localStorage.getItem(KEYS.THEME) === 'light' ? 'light' : 'dark';
    },

    setTheme(theme) {
      const next = theme === 'light' ? 'light' : 'dark';
      global.localStorage.setItem(KEYS.THEME, next);
      return next;
    },

    getLibraries() {
      return readJSON(KEYS.LIBRARIES, StudyPass.LIBRARIES);
    },

    getLibraryById(libraryId) {
      const libs = this.getLibraries();
      return libs.find((l) => l.id === libraryId) || libs[0];
    },

    getCurrentLibrary() {
      const student = this.getCurrentStudent();
      return this.getLibraryById(student ? student.libraryId : null);
    },

    switchStudentLibrary(studentId, libraryId) {
      const lib = this.getLibraryById(libraryId);
      const students = this.getStudents().map((s) =>
        s.id === studentId ? { ...s, libraryId: lib.id } : s
      );
      this.saveStudents(students);
      writeJSON(KEYS.ACTIVE_QR, generateQrToken(lib.id));
      return lib;
    },

    authenticateStudent(identifier, pin) {
      const needle = String(identifier || '').trim().toLowerCase();
      const cleanPin = String(pin || '').trim();
      const student = this.getStudents().find(
        (s) =>
          s.rollNo.toLowerCase() === needle ||
          s.email.toLowerCase() === needle ||
          s.phone === needle
      );
      if (!student) {
        return { ok: false, reason: 'No student account matches that Roll No, Email, or Phone.' };
      }
      if ((student.pin || '1234') !== cleanPin) {
        return { ok: false, reason: 'Incorrect 4-digit PIN. (Demo accounts use 1234)' };
      }
      this.setCurrentUser(student.id);
      this.setLoggedIn(true);
      return { ok: true, student };
    },

    loginDemoStudent(studentId) {
      const s = this.getStudents().find((x) => x.id === studentId);
      if (!s) return null;
      this.setCurrentUser(s.id);
      this.setLoggedIn(true);
      return s;
    },

    logout() {
      this.setLoggedIn(false);
    },

    getCurrentUserId() {
      return global.localStorage.getItem(KEYS.CURRENT_USER) || 'stu_1';
    },

    setCurrentUser(studentId) {
      global.localStorage.setItem(KEYS.CURRENT_USER, studentId);
    },

    getStudents() {
      return readJSON(KEYS.STUDENTS, []);
    },

    saveStudents(students) {
      writeJSON(KEYS.STUDENTS, students);
    },

    getCurrentStudent() {
      const id = this.getCurrentUserId();
      const list = this.getStudents();
      return list.find((s) => s.id === id) || list[0] || null;
    },

    registerStudent(formData) {
      const students = this.getStudents();
      const lib = this.getLibraryById(formData.libraryId);
      const newStudent = {
        id: `stu_${Date.now()}`,
        libraryId: lib.id,
        name: formData.name.trim(),
        rollNo: formData.rollNo.trim().toUpperCase(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        pin: (formData.pin || '1234').trim(),
        section: formData.section,
        year: formData.year,
        goal: (formData.goal || '').trim() || 'Focused Daily Study',
        examDate: formData.examDate || null,
        status: 'pending',
        regId: `REG-${Date.now()}`,
        totalMinutes: 0,
        quizXP: 0,
        streak: 0,
        bestStreak: 0,
        lastStudyDate: null,
        seat: StudyPass.CONFIG.SEAT_IDS[students.length % StudyPass.CONFIG.SEAT_IDS.length],
        planName: 'Starter Trial Pass',
        planDaysLeft: 14,
        kudos: { fire: 0, clap: 0 },
        isAlumni: false,
        createdAt: new Date().toISOString(),
      };
      students.unshift(newStudent);
      this.saveStudents(students);
      this.setCurrentUser(newStudent.id);
      this.setLoggedIn(true);
      return newStudent;
    },

    updateStudentExam(studentId, { goal, examDate }) {
      const students = this.getStudents().map((s) =>
        s.id === studentId ? { ...s, goal: goal || s.goal, examDate: examDate || s.examDate } : s
      );
      this.saveStudents(students);
    },

    updateStudentStatus(studentId, status) {
      const students = this.getStudents().map((s) =>
        s.id === studentId ? { ...s, status } : s
      );
      this.saveStudents(students);
      return students.find((s) => s.id === studentId) || null;
    },

    giveKudos(studentId, type) {
      const key = type === 'clap' ? 'clap' : 'fire';
      let updated = null;
      const students = this.getStudents().map((s) => {
        if (s.id !== studentId) return s;
        const kudos = { fire: 0, clap: 0, ...(s.kudos || {}) };
        kudos[key] += 1;
        updated = { ...s, kudos };
        return updated;
      });
      this.saveStudents(students);
      return updated;
    },

    toggleAlumni(studentId) {
      let updated = null;
      const students = this.getStudents().map((s) => {
        if (s.id !== studentId) return s;
        updated = { ...s, isAlumni: !s.isAlumni };
        return updated;
      });
      this.saveStudents(students);
      return updated;
    },

    getAttendance() {
      return readJSON(KEYS.ATTENDANCE, []);
    },

    saveAttendance(list) {
      writeJSON(KEYS.ATTENDANCE, list);
    },

    getOpenAttendance(studentId) {
      return this.getAttendance().find((a) => a.studentId === studentId && !a.checkOut) || null;
    },

    getActiveQr() {
      const lib = this.getCurrentLibrary();
      const qr = readJSON(KEYS.ACTIVE_QR, null);
      if (!qr || qr.libraryId !== lib.id || Date.now() > qr.issuedAt + StudyPass.CONFIG.QR_ROTATE_SECONDS * 1000) {
        const next = generateQrToken(lib.id);
        writeJSON(KEYS.ACTIVE_QR, next);
        return next;
      }
      return qr;
    },

    validateAndCheckIn(studentId, rawQrText) {
      const student = this.getStudents().find((s) => s.id === studentId);
      if (!student) {
        return { ok: false, reason: 'Student profile not found.' };
      }
      if (student.status !== 'approved') {
        return {
          ok: false,
          reason: `Membership status is "${student.status}". Verify at your library desk first.`,
        };
      }

      const attendance = this.getAttendance();
      const openVisit = attendance.find((a) => a.studentId === studentId && !a.checkOut);
      if (openVisit) {
        return { ok: false, reason: 'You are already checked in. Check out before scanning again.' };
      }

      const dupCutoff = Date.now() - StudyPass.CONFIG.DUPLICATE_CHECKIN_MINUTES * 60 * 1000;
      const recentVisit = attendance.find(
        (a) => a.studentId === studentId && new Date(a.checkIn).getTime() > dupCutoff
      );
      if (recentVisit) {
        return {
          ok: false,
          reason: `Duplicate check-in blocked. Please wait ${StudyPass.CONFIG.DUPLICATE_CHECKIN_MINUTES} minutes between visits.`,
        };
      }

      let parsed = null;
      try {
        parsed = typeof rawQrText === 'string' ? JSON.parse(rawQrText) : rawQrText;
      } catch (_err) {
        return { ok: false, queueable: true, reason: 'Invalid QR code format.' };
      }

      const validLib = this.getLibraries().some((l) => l.id === parsed?.libraryId);
      if (!parsed || !validLib || !parsed.token) {
        return { ok: false, queueable: true, reason: 'Unrecognized library QR code.' };
      }

      if (!parsed.expiresAt || Date.now() > Number(parsed.expiresAt)) {
        return {
          ok: false,
          queueable: true,
          reason: 'QR token expired (older than 2 minutes). Re-scan or save offline.',
        };
      }

      const record = {
        id: `att_${Date.now()}`,
        studentId,
        libraryId: parsed.libraryId,
        checkIn: new Date().toISOString(),
        checkOut: null,
        minutes: 0,
        verified: true,
        pendingSync: false,
      };
      attendance.unshift(record);
      this.saveAttendance(attendance);
      return { ok: true, record };
    },

    queueOfflineCheckIn(studentId, reason) {
      const student = this.getStudents().find((s) => s.id === studentId);
      const attendance = this.getAttendance();
      const record = {
        id: `att_${Date.now()}`,
        studentId,
        libraryId: student ? student.libraryId : StudyPass.LIBRARIES[0].id,
        checkIn: new Date().toISOString(),
        checkOut: null,
        minutes: 0,
        verified: false,
        pendingSync: true,
        note: reason || 'Offline queued scan',
      };
      attendance.unshift(record);
      this.saveAttendance(attendance);
      return record;
    },

    syncPendingAttendance(studentId) {
      let synced = 0;
      const list = this.getAttendance().map((a) => {
        if (a.studentId === studentId && a.pendingSync) {
          synced += 1;
          return { ...a, verified: true, pendingSync: false };
        }
        return a;
      });
      this.saveAttendance(list);
      return synced;
    },

    checkOut(studentId) {
      const attendance = this.getAttendance();
      let updated = null;
      const nowIso = new Date().toISOString();
      const next = attendance.map((a) => {
        if (a.studentId === studentId && !a.checkOut && !updated) {
          const mins = Math.max(
            1,
            Math.round((Date.now() - new Date(a.checkIn).getTime()) / 60000)
          );
          updated = { ...a, checkOut: nowIso, minutes: mins };
          return updated;
        }
        return a;
      });
      this.saveAttendance(next);
      return updated;
    },

    getSessions() {
      return readJSON(KEYS.SESSIONS, []);
    },

    saveSession({ studentId, minutes, type, subject, taskTitle, startedAt, endedAt }) {
      const sessions = this.getSessions();
      const record = {
        id: `ses_${Date.now()}`,
        studentId,
        minutes,
        type,
        subject: subject || 'General Study',
        taskTitle: taskTitle || '',
        startedAt,
        endedAt,
      };
      sessions.unshift(record);
      writeJSON(KEYS.SESSIONS, sessions);

      let unlockedBadge = null;
      if (type === 'focus' && minutes > 0) {
        const beforeStudent = this.getStudents().find((s) => s.id === studentId);
        const visits = this.getAttendance().filter((a) => a.studentId === studentId && a.verified).length;
        const earnedBefore = beforeStudent
          ? StudyPass.CONFIG.BADGES.filter((b) => b.check(beforeStudent, visits)).map((b) => b.id)
          : [];

        const today = todayKey();
        const yesterday = yesterdayKey();
        let afterStudent = null;
        const students = this.getStudents().map((s) => {
          if (s.id !== studentId) return s;
          let nextStreak = s.streak || 0;
          if (s.lastStudyDate === today) {
            nextStreak = Math.max(1, nextStreak);
          } else if (s.lastStudyDate === yesterday) {
            nextStreak += 1;
          } else {
            nextStreak = 1;
          }
          afterStudent = {
            ...s,
            totalMinutes: (s.totalMinutes || 0) + minutes,
            streak: nextStreak,
            bestStreak: Math.max(s.bestStreak || 0, nextStreak),
            lastStudyDate: today,
          };
          return afterStudent;
        });
        this.saveStudents(students);

        if (afterStudent) {
          unlockedBadge = StudyPass.CONFIG.BADGES.find(
            (b) => !earnedBefore.includes(b.id) && b.check(afterStudent, visits)
          ) || null;
        }
      }

      return { record, unlockedBadge };
    },

    getAnnouncements() {
      return readJSON(KEYS.ANNOUNCEMENTS, []);
    },

    markAnnouncementRead(announcementId, studentId) {
      const list = this.getAnnouncements().map((a) => {
        if (a.id !== announcementId) return a;
        const readBy = Array.isArray(a.readBy) ? a.readBy : [];
        if (readBy.includes(studentId)) return a;
        return { ...a, readBy: [...readBy, studentId] };
      });
      writeJSON(KEYS.ANNOUNCEMENTS, list);
      return list;
    },

    toggleAnnouncementBookmark(announcementId, studentId) {
      const list = this.getAnnouncements().map((a) => {
        if (a.id !== announcementId) return a;
        const marks = Array.isArray(a.bookmarkedBy) ? a.bookmarkedBy : [];
        const has = marks.includes(studentId);
        return {
          ...a,
          bookmarkedBy: has ? marks.filter((id) => id !== studentId) : [...marks, studentId],
        };
      });
      writeJSON(KEYS.ANNOUNCEMENTS, list);
      return list;
    },

    getQuizResults() {
      return readJSON(KEYS.QUIZ_RESULTS, []);
    },

    saveQuizResult({ studentId, category, score, total, xp }) {
      const beforeStudent = this.getStudents().find((s) => s.id === studentId);
      const visits = this.getAttendance().filter((a) => a.studentId === studentId && a.verified).length;
      const earnedBefore = beforeStudent
        ? StudyPass.CONFIG.BADGES.filter((b) => b.check(beforeStudent, visits)).map((b) => b.id)
        : [];

      const results = this.getQuizResults();
      const record = {
        id: `qr_${Date.now()}`,
        studentId,
        category,
        score,
        total,
        xp,
        completedAt: new Date().toISOString(),
      };
      results.unshift(record);
      writeJSON(KEYS.QUIZ_RESULTS, results);

      let afterStudent = null;
      const students = this.getStudents().map((s) => {
        if (s.id !== studentId) return s;
        afterStudent = { ...s, quizXP: (s.quizXP || 0) + xp };
        return afterStudent;
      });
      this.saveStudents(students);

      const unlockedBadge = afterStudent
        ? StudyPass.CONFIG.BADGES.find(
            (b) => !earnedBefore.includes(b.id) && b.check(afterStudent, visits)
          ) || null
        : null;

      return { record, unlockedBadge };
    },

    getGoals(studentId) {
      return readJSON(KEYS.GOALS, []).filter((g) => g.studentId === studentId);
    },

    addGoal(studentId, text, subject = 'General') {
      const all = readJSON(KEYS.GOALS, []);
      const item = {
        id: `g_${Date.now()}`,
        studentId,
        subject: subject || 'General',
        text: text.trim(),
        done: false,
      };
      all.unshift(item);
      writeJSON(KEYS.GOALS, all);
      return item;
    },

    toggleGoal(goalId) {
      const all = readJSON(KEYS.GOALS, []).map((g) =>
        g.id === goalId ? { ...g, done: !g.done } : g
      );
      writeJSON(KEYS.GOALS, all);
    },

    deleteGoal(goalId) {
      const all = readJSON(KEYS.GOALS, []).filter((g) => g.id !== goalId);
      writeJSON(KEYS.GOALS, all);
    },

    getVault(studentId) {
      return readJSON(KEYS.VAULT, []).filter((v) => v.studentId === studentId);
    },

    addVaultNote(studentId, { subject, title, note, reviewTag }) {
      const all = readJSON(KEYS.VAULT, []);
      const item = {
        id: `v_${Date.now()}`,
        studentId,
        subject: (subject || 'General').trim(),
        title: title.trim(),
        note: (note || '').trim(),
        reviewTag: reviewTag || 'Revise in 1d',
        masteredCount: 0,
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.VAULT, all);
      return item;
    },

    reviewFlashcard(noteId, gotIt) {
      const all = readJSON(KEYS.VAULT, []).map((v) => {
        if (v.id !== noteId) return v;
        const count = gotIt ? (v.masteredCount || 0) + 1 : 0;
        const reviewTag = count >= 2 ? 'Revise in 21d' : count === 1 ? 'Revise in 7d' : 'Revise in 1d';
        return { ...v, masteredCount: count, reviewTag };
      });
      writeJSON(KEYS.VAULT, all);
    },

    deleteVaultNote(noteId) {
      const all = readJSON(KEYS.VAULT, []).filter((v) => v.id !== noteId);
      writeJSON(KEYS.VAULT, all);
    },

    getMockTests(studentId) {
      return readJSON(KEYS.MOCK_TESTS, []).filter((m) => m.studentId === studentId);
    },

    addMockTest(studentId, { title, score, maxScore }) {
      const all = readJSON(KEYS.MOCK_TESTS, []);
      const item = {
        id: `mt_${Date.now()}`,
        studentId,
        title: title.trim(),
        score: Number(score) || 0,
        maxScore: Math.max(1, Number(maxScore) || 100),
        date: todayKey(),
      };
      all.push(item);
      writeJSON(KEYS.MOCK_TESTS, all);
      return item;
    },

    getSeatBookings(libraryId, dateStr = todayKey()) {
      return readJSON(KEYS.BOOKINGS, []).filter(
        (b) => b.date === dateStr && (!libraryId || b.libraryId === libraryId)
      );
    },

    bookSeat(studentId, seatId, slot) {
      const student = this.getStudents().find((s) => s.id === studentId);
      const libraryId = student ? student.libraryId : StudyPass.LIBRARIES[0].id;
      const today = todayKey();
      const all = readJSON(KEYS.BOOKINGS, []).filter(
        (b) => !(b.date === today && b.studentId === studentId)
      );
      const conflict = all.find(
        (b) => b.date === today && b.libraryId === libraryId && b.seatId === seatId && b.slot === slot
      );
      if (conflict) {
        return { ok: false, reason: `Seat ${seatId} is already booked for ${slot}.` };
      }
      const booking = {
        id: `bk_${Date.now()}`,
        libraryId,
        seatId,
        studentId,
        slot,
        date: today,
        createdAt: new Date().toISOString(),
      };
      all.unshift(booking);
      writeJSON(KEYS.BOOKINGS, all);

      const students = this.getStudents().map((s) =>
        s.id === studentId ? { ...s, seat: seatId } : s
      );
      this.saveStudents(students);
      return { ok: true, booking };
    },

    submitFeedback(studentId, { category, message }) {
      const all = readJSON(KEYS.FEEDBACK, []);
      const item = {
        id: `fb_${Date.now()}`,
        studentId,
        category: category || 'General',
        message: message.trim(),
        status: 'sent',
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.FEEDBACK, all);
      return item;
    },

    getReceipts(studentId) {
      return readJSON(KEYS.RECEIPTS, []).filter((r) => r.studentId === studentId);
    },

    getTimerState() {
      return readJSON(KEYS.TIMER_STATE, null);
    },

    saveTimerState(state) {
      if (!state) {
        global.localStorage.removeItem(KEYS.TIMER_STATE);
      } else {
        writeJSON(KEYS.TIMER_STATE, state);
      }
    },

    getAmbientSound() {
      return global.localStorage.getItem(KEYS.SOUND_PREF) || 'off';
    },

    setAmbientSound(soundKey) {
      global.localStorage.setItem(KEYS.SOUND_PREF, soundKey || 'off');
    },

    /* ---------- Research Papers ---------- */
    getResearchPapers(studentId) {
      return readJSON(KEYS.RESEARCH_PAPERS, []).filter((r) => r.studentId === studentId);
    },
    addResearchPaper(studentId, { title, track, status, journal, publishedAt, abstract }) {
      const all = readJSON(KEYS.RESEARCH_PAPERS, []);
      const item = {
        id: `rp_${Date.now()}`,
        studentId,
        title: (title || '').trim(),
        track: track || 'General',
        status: status || 'Draft',
        journal: (journal || '').trim(),
        publishedAt: publishedAt || null,
        abstract: (abstract || '').trim(),
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.RESEARCH_PAPERS, all);
      return item;
    },
    updateResearchPaper(paperId, updates) {
      const all = readJSON(KEYS.RESEARCH_PAPERS, []).map((r) =>
        r.id === paperId ? { ...r, ...updates } : r
      );
      writeJSON(KEYS.RESEARCH_PAPERS, all);
      return all.find((r) => r.id === paperId) || null;
    },
    deleteResearchPaper(paperId) {
      const all = readJSON(KEYS.RESEARCH_PAPERS, []).filter((r) => r.id !== paperId);
      writeJSON(KEYS.RESEARCH_PAPERS, all);
    },

    /* ---------- Career Goals ---------- */
    getCareerGoals(studentId) {
      return readJSON(KEYS.CAREER_GOALS, []).filter((c) => c.studentId === studentId);
    },
    addCareerGoal(studentId, { title, track, targetDate, status, notes }) {
      const all = readJSON(KEYS.CAREER_GOALS, []);
      const item = {
        id: `cg_${Date.now()}`,
        studentId,
        title: (title || '').trim(),
        track: track || 'General',
        targetDate: targetDate || null,
        status: status || 'Active',
        notes: (notes || '').trim(),
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.CAREER_GOALS, all);
      return item;
    },
    updateCareerGoal(goalId, updates) {
      const all = readJSON(KEYS.CAREER_GOALS, []).map((c) =>
        c.id === goalId ? { ...c, ...updates } : c
      );
      writeJSON(KEYS.CAREER_GOALS, all);
      return all.find((c) => c.id === goalId) || null;
    },
    deleteCareerGoal(goalId) {
      const all = readJSON(KEYS.CAREER_GOALS, []).filter((c) => c.id !== goalId);
      writeJSON(KEYS.CAREER_GOALS, all);
    },

    /* ---------- Internship Tracker ---------- */
    getInternships(studentId) {
      return readJSON(KEYS.INTERNSHIPS, []).filter((i) => i.studentId === studentId);
    },
    addInternship(studentId, { company, role, status, appliedAt, notes }) {
      const all = readJSON(KEYS.INTERNSHIPS, []);
      const item = {
        id: `in_${Date.now()}`,
        studentId,
        company: (company || '').trim(),
        role: (role || '').trim(),
        status: status || 'Applied',
        appliedAt: appliedAt || new Date().toISOString(),
        notes: (notes || '').trim(),
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.INTERNSHIPS, all);
      return item;
    },
    updateInternship(internshipId, updates) {
      const all = readJSON(KEYS.INTERNSHIPS, []).map((i) =>
        i.id === internshipId ? { ...i, ...updates } : i
      );
      writeJSON(KEYS.INTERNSHIPS, all);
      return all.find((i) => i.id === internshipId) || null;
    },
    deleteInternship(internshipId) {
      const all = readJSON(KEYS.INTERNSHIPS, []).filter((i) => i.id !== internshipId);
      writeJSON(KEYS.INTERNSHIPS, all);
    },

    /* ---------- Resume Builder ---------- */
    getResumeItems(studentId) {
      return readJSON(KEYS.RESUME_ITEMS, []).filter((r) => r.studentId === studentId);
    },
    addResumeItem(studentId, { section, content, order }) {
      const all = readJSON(KEYS.RESUME_ITEMS, []);
      const item = {
        id: `rs_${Date.now()}`,
        studentId,
        section: section || 'General',
        content: (content || '').trim(),
        order: order != null ? Number(order) : all.length,
        createdAt: new Date().toISOString(),
      };
      all.push(item);
      writeJSON(KEYS.RESUME_ITEMS, all);
      return item;
    },
    updateResumeItem(itemId, updates) {
      const all = readJSON(KEYS.RESUME_ITEMS, []).map((r) =>
        r.id === itemId ? { ...r, ...updates } : r
      );
      writeJSON(KEYS.RESUME_ITEMS, all);
      return all.find((r) => r.id === itemId) || null;
    },
    deleteResumeItem(itemId) {
      const all = readJSON(KEYS.RESUME_ITEMS, []).filter((r) => r.id !== itemId);
      writeJSON(KEYS.RESUME_ITEMS, all);
    },
    setResumeComplete(studentId, complete) {
      const ctxKey = KEYS.ACHIEVEMENT_CTX;
      const ctx = readJSON(ctxKey, {});
      if (!ctx[studentId]) ctx[studentId] = {};
      ctx[studentId].resumeComplete = complete;
      writeJSON(ctxKey, ctx);
    },

    /* ---------- Daily Check-in / Streak Freeze ---------- */
    getDailyCheckins(studentId) {
      return readJSON(KEYS.DAILY_CHECKINS, []).filter((d) => d.studentId === studentId);
    },
    checkInToday(studentId) {
      const today = todayKey();
      const all = readJSON(KEYS.DAILY_CHECKINS, []);
      const existing = all.find((d) => d.studentId === studentId && d.date === today);
      if (existing) return { ok: false, reason: 'Already checked in today', item: existing };
      const item = {
        id: `dc_${Date.now()}`,
        studentId,
        date: today,
        xpAwarded: StudyPass.CONFIG.DAILY_CHECKIN_REWARD_XP,
        streakBonus: StudyPass.CONFIG.DAILY_CHECKIN_STREAK_BONUS,
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.DAILY_CHECKINS, all);
      return { ok: true, item };
    },
    hasCheckedInToday(studentId) {
      const today = todayKey();
      const all = readJSON(KEYS.DAILY_CHECKINS, []);
      return Boolean(all.find((d) => d.studentId === studentId && d.date === today));
    },

    getStreakFreezes(studentId) {
      const ctx = readJSON(KEYS.ACHIEVEMENT_CTX, {});
      const sCtx = ctx[studentId] || {};
      return {
        used: Boolean(sCtx.streakFreezeUsed),
        remaining: Math.max(0, (sCtx.streakFreezeRemaining ?? StudyPass.CONFIG.STREAK_FREEZE_MAX)),
      };
    },
    useStreakFreeze(studentId) {
      const ctxKey = KEYS.ACHIEVEMENT_CTX;
      const ctx = readJSON(ctxKey, {});
      if (!ctx[studentId]) ctx[studentId] = {};
      const sCtx = ctx[studentId];
      const remaining = Math.max(0, (sCtx.streakFreezeRemaining ?? StudyPass.CONFIG.STREAK_FREEZE_MAX));
      if (remaining <= 0) return { ok: false, reason: 'No streak freezes left' };
      sCtx.streakFreezeRemaining = remaining - 1;
      sCtx.streakFreezeUsed = true;
      writeJSON(ctxKey, ctx);
      return { ok: true, remaining: sCtx.streakFreezeRemaining };
    },
    getAchievementContext(studentId) {
      return readJSON(KEYS.ACHIEVEMENT_CTX, {})[studentId] || {};
    },
  };

  StudyPass.Store = Store;
})(window);
