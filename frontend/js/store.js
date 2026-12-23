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
    DASHBOARD_CONFIG: 'sp_dashboardConfig',
    WEEKLY_TARGETS: 'sp_weeklyTargets',
    REVISION_HISTORY: 'sp_revisionHistory',
    FRIENDS: 'sp_friends',
    RANK_SNAPSHOTS: 'sp_rankSnapshots',
    KUDOS_LOG: 'sp_kudosLog',
    CAREER_PROJECTS: 'sp_careerProjects',
    CAREER_SKILLS: 'sp_careerSkills',
    CAREER_CERTS: 'sp_careerCerts',
    PREP_TASKS: 'sp_prepTasks',
    NOTIFICATION_PREFS: 'sp_notifPrefs',
    PRIVACY_SETTINGS: 'sp_privacySettings',
    NOTIFICATIONS_READ: 'sp_notifsRead',
    COMMUNITY_GROUPS: 'sp_commGroups',
    COMMUNITY_POSTS: 'sp_commPosts',
    SHARED_NOTES: 'sp_sharedNotes',
    MODERATION_REPORTS: 'sp_modReports',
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
        writeJSON(KEYS.REVISION_HISTORY, seed.revisionHistory || []);
        writeJSON(KEYS.FRIENDS, { stu_1: ['stu_2', 'stu_3', 'stu_4', 'stu_9'] });
        writeJSON(KEYS.RANK_SNAPSHOTS, {
          stu_1: {
            stu_1: 1,
            stu_2: -2,
            stu_3: 2,
            stu_4: -1,
            stu_5: 3,
            stu_9: 1,
            stu_17: 2,
          },
        });
        writeJSON(KEYS.KUDOS_LOG, {});
        writeJSON(KEYS.CAREER_PROJECTS, [
          { id: 'pj_1', studentId: 'stu_1', title: 'Apex Study Hall Analytics Dashboard', stack: 'JS, HTML/CSS, Prisma', status: 'Completed', repoUrl: 'https://github.com/infinityzeropawan/Library-app', summary: 'Mobile-first student productivity & attendance tracking OS.' },
          { id: 'pj_2', studentId: 'stu_1', title: 'Distributed KV Cache Simulator', stack: 'C++, Raft Consensus', status: 'In Progress', repoUrl: '', summary: 'Fault-tolerant key-value store with quorum replication.' },
        ]);
        writeJSON(KEYS.CAREER_SKILLS, [
          { id: 'sk_1', studentId: 'stu_1', name: 'Data Structures & Algorithms', level: 'Advanced', category: 'Core CS' },
          { id: 'sk_2', studentId: 'stu_1', name: 'SQL & Relational Modeling', level: 'Advanced', category: 'Databases' },
          { id: 'sk_3', studentId: 'stu_1', name: 'JavaScript / TypeScript', level: 'Intermediate', category: 'Web' },
        ]);
        writeJSON(KEYS.CAREER_CERTS, [
          { id: 'ct_1', studentId: 'stu_1', title: 'DBMS & SQL Mastery', issuer: 'NPTEL IIT Madras', date: '2026-10-12', credentialId: 'NPTEL-26-8841' },
        ]);
        writeJSON(KEYS.PREP_TASKS, [
          { id: 'pr_1', studentId: 'stu_1', track: 'DSA & Coding', title: 'Complete Striver A2Z Graph & DP Sheets', done: false, dueDate: '2027-01-10' },
          { id: 'pr_2', studentId: 'stu_1', track: 'CS Fundamentals', title: 'Revise OS Deadlocks, Paging & TCP Handshake', done: true, dueDate: '2026-12-28' },
          { id: 'pr_3', studentId: 'stu_1', track: 'System Design', title: 'Practice URL Shortener & Rate Limiter design', done: false, dueDate: '2027-01-05' },
        ]);
        writeJSON(KEYS.NOTIFICATIONS_READ, {});
        writeJSON(KEYS.CAREER_GOALS, [
          { id: 'cg_1', studentId: 'stu_1', title: 'Crack GATE CS Under AIR 200', track: 'Competitive Exams', targetDate: '2027-02-07', status: 'Active', notes: '2 full mocks per week + error analysis.' },
        ]);
        writeJSON(KEYS.RESEARCH_PAPERS, [
          { id: 'rp_1', studentId: 'stu_1', title: 'Spaced Repetition Scheduling in Student Libraries', track: 'AI / Machine Learning', status: 'Draft', journal: 'Student EdTech Symposium', publishedAt: '', abstract: 'Evaluating adaptive interval spacing among exam aspirants.' },
        ]);
        writeJSON(KEYS.INTERNSHIPS, [
          { id: 'in_1', studentId: 'stu_1', company: 'Razorpay', role: 'SDE Intern', kind: 'Internship', status: 'Interview', appliedAt: new Date(Date.now() - 5 * 86400000).toISOString(), deadline: '2027-01-04', notes: 'Round 1 DSA scheduled next week.' },
        ]);
        writeJSON(KEYS.RESUME_ITEMS, [
          { id: 'rs_1', studentId: 'stu_1', section: 'Education', content: 'B.Tech in Computer Science (2023–2027) · CGPA 8.7/10', order: 1 },
          { id: 'rs_2', studentId: 'stu_1', section: 'Projects', content: 'Apex Study Hall — Built responsive EdTech library & quiz platform.', order: 2 },
        ]);
        writeJSON(KEYS.COMMUNITY_GROUPS, [
          { id: 'grp_1', name: 'GATE CS 2027 Sprint', exam: 'GATE CS', libraryName: 'Apex Study Hall', members: ['stu_1', 'stu_2', 'stu_4'], activeFocusCount: 4, dailyTargetHours: 6, createdAt: new Date(Date.now() - 86400000 * 6).toISOString() },
          { id: 'grp_2', name: 'DSA & SDE Placement Circle', exam: 'Placements', libraryName: 'All Libraries', members: ['stu_1', 'stu_3', 'stu_9'], activeFocusCount: 6, dailyTargetHours: 4, createdAt: new Date(Date.now() - 86400000 * 4).toISOString() },
          { id: 'grp_3', name: 'UPSC & Polity Morning Hall', exam: 'UPSC Prelims', libraryName: 'Apex Study Hall', members: ['stu_4', 'stu_17'], activeFocusCount: 3, dailyTargetHours: 7, createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
        ]);
        writeJSON(KEYS.COMMUNITY_POSTS, [
          { id: 'cp_1', room: 'GATE CS Doubt Room', authorId: 'stu_2', authorName: 'Priya Singh', section: 'CSE-A', message: 'Tip: Always verify B+ Tree order vs key capacity before solving disk block questions!', createdAt: new Date(Date.now() - 3600000 * 3).toISOString(), likes: 5, reported: false },
          { id: 'cp_2', room: 'Placement & DSA', authorId: 'stu_3', authorName: 'Aman Gupta', section: 'CSE-A', message: 'Anyone up for a 50-min mock Graph & DP session at 4 PM?', createdAt: new Date(Date.now() - 3600000).toISOString(), likes: 4, reported: false },
          { id: 'cp_3', room: 'SSC & Quant Prep', authorId: 'stu_19', authorName: 'Kavya Menon', section: 'IT-A', message: 'Remember to multiply m/s by 18/5 for km/h conversions on speed drills.', createdAt: new Date(Date.now() - 7200000).toISOString(), likes: 3, reported: false },
        ]);
        writeJSON(KEYS.SHARED_NOTES, [
          { id: 'sn_1', authorId: 'stu_2', authorName: 'Priya Singh', subject: 'DBMS', title: 'B+ Tree vs B-Tree Quick Table', note: 'B+ Trees store data pointers only in leaf nodes and link leaves sequentially for fast range scans.', clones: 12, createdAt: new Date(Date.now() - 86400000).toISOString() },
          { id: 'sn_2', authorId: 'stu_9', authorName: 'Karan Patel', subject: 'Algorithms', title: 'Dijkstra vs Bellman-Ford', note: 'Dijkstra requires non-negative edges O((V+E) log V); Bellman-Ford detects negative cycles in O(VE).', clones: 9, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
        ]);
        writeJSON(KEYS.MODERATION_REPORTS, []);
        writeJSON(KEYS.MOCK_TESTS, seed.mockTests);
        writeJSON(KEYS.BOOKINGS, seed.seatBookings);
        writeJSON(KEYS.FEEDBACK, seed.feedback);
        writeJSON(KEYS.RECEIPTS, seed.receipts);
        global.localStorage.setItem(KEYS.CURRENT_USER, seed.currentUser);
        global.localStorage.setItem(KEYS.AUTH_LOGGED_IN, 'false');
        if (!global.localStorage.getItem(KEYS.THEME)) {
          global.localStorage.setItem(KEYS.THEME, 'light');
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
        seat: 'Pending',
        shift: 'Pending',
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

    updateStudentProfile(studentId, updates) {
      let updated = null;
      const students = this.getStudents().map((s) => {
        if (s.id !== studentId) return s;
        updated = {
          ...s,
          name: updates.name !== undefined ? String(updates.name).trim() || s.name : s.name,
          email: updates.email !== undefined ? String(updates.email).trim().toLowerCase() || s.email : s.email,
          phone: updates.phone !== undefined ? String(updates.phone).trim() || s.phone : s.phone,
          section: updates.section !== undefined ? updates.section : s.section,
          year: updates.year !== undefined ? updates.year : s.year,
          goal: updates.goal !== undefined ? String(updates.goal).trim() || s.goal : s.goal,
          examDate: updates.examDate !== undefined ? updates.examDate : s.examDate,
        };
        return updated;
      });
      this.saveStudents(students);
      return updated;
    },

    updateStudentPin(studentId, currentPin, newPin) {
      const student = this.getStudents().find((s) => s.id === studentId);
      if (!student) return { ok: false, reason: 'Student not found.' };
      if (String(student.pin || '1234') !== String(currentPin || '').trim()) {
        return { ok: false, reason: 'Current PIN is incorrect.' };
      }
      if (!/^\d{4}$/.test(String(newPin || '').trim())) {
        return { ok: false, reason: 'New PIN must be 4 digits.' };
      }
      const students = this.getStudents().map((s) =>
        s.id === studentId ? { ...s, pin: String(newPin).trim() } : s
      );
      this.saveStudents(students);
      return { ok: true };
    },

    updateStudentStatus(studentId, status) {
      const students = this.getStudents().map((s, idx) => {
        if (s.id !== studentId) return s;
        if (status === 'approved') {
          return {
            ...s,
            status,
            seat: !s.seat || s.seat === 'Pending' ? StudyPass.CONFIG.SEAT_IDS[idx % StudyPass.CONFIG.SEAT_IDS.length] : s.seat,
            shift: !s.shift || s.shift === 'Pending' ? StudyPass.CONFIG.TIME_SLOTS[idx % StudyPass.CONFIG.TIME_SLOTS.length] : s.shift,
          };
        }
        return { ...s, status };
      });
      this.saveStudents(students);
      return students.find((s) => s.id === studentId) || null;
    },

    giveKudos(studentId, type) {
      const senderId = this.getCurrentUserId() || 'anon';
      const today = todayKey();
      const log = readJSON(KEYS.KUDOS_LOG, {});
      const logKey = `${senderId}::${studentId}::${type}::${today}`;
      if (senderId === studentId) {
        return { ok: false, reason: 'Earn kudos from peers rather than self-boosting.' };
      }
      if (log[logKey]) {
        return { ok: false, reason: `Already sent ${type} kudos today.` };
      }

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
      log[logKey] = Date.now();
      writeJSON(KEYS.KUDOS_LOG, log);
      return { ok: true, student: updated };
    },

    getFriends(studentId) {
      const map = readJSON(KEYS.FRIENDS, {});
      return Array.isArray(map[studentId]) ? map[studentId] : [];
    },

    isFriend(studentId, targetId) {
      return this.getFriends(studentId).includes(targetId);
    },

    toggleFriend(studentId, targetId) {
      if (!studentId || !targetId || studentId === targetId) return false;
      const map = readJSON(KEYS.FRIENDS, {});
      const current = Array.isArray(map[studentId]) ? map[studentId] : [];
      const exists = current.includes(targetId);
      map[studentId] = exists ? current.filter((id) => id !== targetId) : [...current, targetId];
      writeJSON(KEYS.FRIENDS, map);
      return !exists;
    },

    getRankDeltas(scopeKey, rankedStudentIds) {
      const snapshots = readJSON(KEYS.RANK_SNAPSHOTS, {});
      const prevMap = snapshots[scopeKey] || {};
      const nextCurr = {};
      const deltas = {};
      rankedStudentIds.forEach((sid, idx) => {
        const rank = idx + 1;
        nextCurr[sid] = rank;
        if (typeof prevMap[sid] === 'number' && !scopeKey.startsWith('seed_')) {
          deltas[sid] = prevMap[sid] - rank;
        } else {
          // Baseline movement from initial week snapshot
          const seedOffset = snapshots.stu_1 && typeof snapshots.stu_1[sid] === 'number' ? snapshots.stu_1[sid] : ((idx % 3) - 1);
          deltas[sid] = seedOffset;
        }
      });
      return deltas;
    },

    saveRankSnapshot(scopeKey, rankedStudentIds) {
      const snapshots = readJSON(KEYS.RANK_SNAPSHOTS, {});
      const next = {};
      rankedStudentIds.forEach((sid, idx) => {
        next[sid] = idx + 1;
      });
      snapshots[scopeKey] = next;
      writeJSON(KEYS.RANK_SNAPSHOTS, snapshots);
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

    saveSession({ studentId, minutes, type, subject, taskTitle, startedAt, endedAt, idempotencyKey }) {
      const sessions = this.getSessions();
      if (idempotencyKey) {
        const dup = sessions.find((s) => s.idempotencyKey === idempotencyKey);
        if (dup) return { duplicate: true, record: dup, unlockedBadge: null };
      }

      const recentFocus = sessions.find(
        (s) =>
          s.studentId === studentId &&
          s.type === 'focus' &&
          Date.now() - new Date(s.endedAt || s.startedAt).getTime() < 8000
      );
      if (type === 'focus' && recentFocus) {
        return { duplicate: true, record: recentFocus, unlockedBadge: null };
      }

      const xpEarned = type === 'focus' && minutes > 0 ? Math.min(60, Math.max(5, Math.round(minutes / 2))) : 0;
      const record = {
        id: `ses_${Date.now()}`,
        studentId,
        minutes,
        type,
        subject: subject || 'General Study',
        taskTitle: taskTitle || '',
        xpEarned,
        idempotencyKey: idempotencyKey || null,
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
            quizXP: (s.quizXP || 0) + xpEarned,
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

      return { duplicate: false, record, xpEarned, unlockedBadge };
    },

    getDashboardConfig(studentId) {
      const defaults = {
        weeklyChart: true,
        goals: true,
        buddies: true,
        deadlines: true,
        achievements: true,
        updates: true,
        warriors: true,
        careerPulse: true,
      };
      const all = readJSON(KEYS.DASHBOARD_CONFIG, {});
      return { ...defaults, ...(all[studentId] || {}) };
    },

    saveDashboardConfig(studentId, nextCfg) {
      const all = readJSON(KEYS.DASHBOARD_CONFIG, {});
      all[studentId] = { ...this.getDashboardConfig(studentId), ...nextCfg };
      writeJSON(KEYS.DASHBOARD_CONFIG, all);
      return all[studentId];
    },

    getWeeklyTargetMinutes(studentId) {
      const all = readJSON(KEYS.WEEKLY_TARGETS, {});
      return Number(all[studentId]) || StudyPass.CONFIG.DEFAULT_WEEKLY_TARGET_MINUTES;
    },

    setWeeklyTargetMinutes(studentId, minutes) {
      const all = readJSON(KEYS.WEEKLY_TARGETS, {});
      const val = Math.max(60, Math.min(6000, Math.round(Number(minutes) || 1680)));
      all[studentId] = val;
      writeJSON(KEYS.WEEKLY_TARGETS, all);
      return val;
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

    hasCompletedDailyQuizToday(studentId) {
      const today = todayKey();
      return this.getQuizResults().some(
        (r) => r.studentId === studentId && r.mode === 'daily' && String(r.completedAt || '').slice(0, 10) === today
      );
    },

    saveQuizResult({
      studentId,
      category,
      examCategory = 'All Exams',
      mode = 'topic',
      score,
      total,
      xp,
      elapsedSec = 0,
      weakTopics = [],
    }) {
      const safeTotal = Math.max(1, Number(total) || 1);
      const safeScore = Math.max(0, Math.min(safeTotal, Number(score) || 0));
      const accuracy = Math.round((safeScore / safeTotal) * 100);
      const avgSpeedSec = elapsedSec > 0 ? Math.max(1, Math.round(elapsedSec / safeTotal)) : 10;

      // Prevent duplicate daily quiz XP reward on the same day
      const alreadyDaily = mode === 'daily' && this.hasCompletedDailyQuizToday(studentId);
      const grantedXp = alreadyDaily ? 0 : Math.max(0, Number(xp) || 0);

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
        examCategory,
        mode,
        score: safeScore,
        total: safeTotal,
        accuracy,
        avgSpeedSec,
        weakTopics: Array.isArray(weakTopics) ? weakTopics : [],
        xp: grantedXp,
        practiceOnly: alreadyDaily,
        completedAt: new Date().toISOString(),
      };
      results.unshift(record);
      writeJSON(KEYS.QUIZ_RESULTS, results);

      let afterStudent = null;
      const students = this.getStudents().map((s) => {
        if (s.id !== studentId) return s;
        afterStudent = { ...s, quizXP: (s.quizXP || 0) + grantedXp };
        return afterStudent;
      });
      this.saveStudents(students);

      const unlockedBadge = afterStudent
        ? StudyPass.CONFIG.BADGES.find(
            (b) => !earnedBefore.includes(b.id) && b.check(afterStudent, visits)
          ) || null
        : null;

      return { record, grantedXp, alreadyDaily, unlockedBadge };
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

    getRevisionHistory(studentId) {
      return readJSON(KEYS.REVISION_HISTORY, []).filter((h) => h.studentId === studentId);
    },

    logRevisionHistory(studentId, { noteId, title, subject, outcome }) {
      const all = readJSON(KEYS.REVISION_HISTORY, []);
      const entry = {
        id: `rh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        studentId,
        noteId: noteId || '',
        title: title || 'Revision Note',
        subject: subject || 'General',
        outcome: outcome || 'Reviewed',
        reviewedAt: new Date().toISOString(),
      };
      all.unshift(entry);
      writeJSON(KEYS.REVISION_HISTORY, all.slice(0, 100));
      return entry;
    },

    addVaultNote(studentId, { subject, category, tags, title, question, note, reviewTag, isDifficult, reminderOn }) {
      const all = readJSON(KEYS.VAULT, []);
      const parsedTags = Array.isArray(tags)
        ? tags
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
      const days = reviewTag && reviewTag.includes('21d') ? 21 : reviewTag && reviewTag.includes('7d') ? 7 : 1;
      const dueDt = new Date();
      dueDt.setDate(dueDt.getDate() + (reviewTag && reviewTag.includes('Due') ? 0 : days));

      const item = {
        id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        studentId,
        subject: (subject || 'General').trim(),
        category: (category || 'Concept Note').trim(),
        tags: parsedTags,
        title: title.trim(),
        question: (question || title || '').trim(),
        note: (note || '').trim(),
        reviewTag: reviewTag || 'Revise in 1d',
        nextReviewDate: todayKey(dueDt),
        reminderOn: reminderOn !== false,
        isDifficult: Boolean(isDifficult) || category === 'Difficult Question',
        masteredCount: 0,
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.VAULT, all);
      return item;
    },

    updateVaultNote(noteId, updates) {
      let updated = null;
      const all = readJSON(KEYS.VAULT, []).map((v) => {
        if (v.id !== noteId) return v;
        const parsedTags =
          updates.tags === undefined
            ? v.tags || []
            : Array.isArray(updates.tags)
              ? updates.tags
              : String(updates.tags || '')
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean);
        updated = {
          ...v,
          subject: updates.subject !== undefined ? String(updates.subject).trim() : v.subject,
          category: updates.category !== undefined ? String(updates.category).trim() : v.category,
          tags: parsedTags,
          title: updates.title !== undefined ? String(updates.title).trim() : v.title,
          question: updates.question !== undefined ? String(updates.question).trim() : v.question || v.title,
          note: updates.note !== undefined ? String(updates.note).trim() : v.note,
          reviewTag: updates.reviewTag !== undefined ? updates.reviewTag : v.reviewTag,
          isDifficult: updates.isDifficult !== undefined ? Boolean(updates.isDifficult) : v.isDifficult,
          reminderOn: updates.reminderOn !== undefined ? Boolean(updates.reminderOn) : v.reminderOn,
          updatedAt: new Date().toISOString(),
        };
        return updated;
      });
      writeJSON(KEYS.VAULT, all);
      return updated;
    },

    toggleVaultDifficult(noteId) {
      let result = null;
      const all = readJSON(KEYS.VAULT, []).map((v) => {
        if (v.id !== noteId) return v;
        result = { ...v, isDifficult: !v.isDifficult };
        return result;
      });
      writeJSON(KEYS.VAULT, all);
      return result;
    },

    toggleVaultReminder(noteId) {
      let result = null;
      const all = readJSON(KEYS.VAULT, []).map((v) => {
        if (v.id !== noteId) return v;
        result = { ...v, reminderOn: !v.reminderOn };
        return result;
      });
      writeJSON(KEYS.VAULT, all);
      return result;
    },

    reviewFlashcard(noteId, gotIt) {
      let reviewedItem = null;
      const all = readJSON(KEYS.VAULT, []).map((v) => {
        if (v.id !== noteId) return v;
        const count = gotIt ? (v.masteredCount || 0) + 1 : 0;
        const days = count >= 2 ? 21 : count === 1 ? 7 : 1;
        const reviewTag = count >= 2 ? 'Revise in 21d' : count === 1 ? 'Revise in 7d' : 'Revise in 1d';
        const nextDt = new Date();
        nextDt.setDate(nextDt.getDate() + days);
        reviewedItem = {
          ...v,
          masteredCount: count,
          reviewTag,
          nextReviewDate: todayKey(nextDt),
          isDifficult: gotIt ? false : Boolean(v.isDifficult),
        };
        return reviewedItem;
      });
      writeJSON(KEYS.VAULT, all);
      if (reviewedItem) {
        this.logRevisionHistory(reviewedItem.studentId, {
          noteId: reviewedItem.id,
          title: reviewedItem.title,
          subject: reviewedItem.subject,
          outcome: gotIt ? `Mastered · ${reviewedItem.reviewTag}` : 'Needs Practice · Reset to 1d',
        });
      }
      return reviewedItem;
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

    getFeedback(studentId) {
      return readJSON(KEYS.FEEDBACK, []).filter((f) => f.studentId === studentId);
    },

    submitFeedback(studentId, { category, message }) {
      const all = readJSON(KEYS.FEEDBACK, []);
      const item = {
        id: `fb_${Date.now()}`,
        studentId,
        category: category || 'General',
        message: message.trim(),
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.FEEDBACK, all);
      return item;
    },

    getNotificationPrefs(studentId) {
      const defaults = {
        goals: true,
        revision: true,
        exams: true,
        membership: true,
        announcements: true,
        achievements: true,
        groups: true,
        account: true,
      };
      const all = readJSON(KEYS.NOTIFICATION_PREFS, {});
      return { ...defaults, ...(all[studentId] || {}) };
    },

    saveNotificationPrefs(studentId, prefs) {
      const all = readJSON(KEYS.NOTIFICATION_PREFS, {});
      all[studentId] = { ...this.getNotificationPrefs(studentId), ...prefs };
      writeJSON(KEYS.NOTIFICATION_PREFS, all);
      return all[studentId];
    },

    getPrivacySettings(studentId) {
      const defaults = {
        showOnLeaderboard: true,
        shareStudyStatus: true,
        allowGroupInvites: true,
        publicNotes: false,
      };
      const all = readJSON(KEYS.PRIVACY_SETTINGS, {});
      return { ...defaults, ...(all[studentId] || {}) };
    },

    savePrivacySettings(studentId, settings) {
      const all = readJSON(KEYS.PRIVACY_SETTINGS, {});
      all[studentId] = { ...this.getPrivacySettings(studentId), ...settings };
      writeJSON(KEYS.PRIVACY_SETTINGS, all);
      return all[studentId];
    },

    getReadNotificationIds(studentId) {
      const all = readJSON(KEYS.NOTIFICATIONS_READ, {});
      return Array.isArray(all[studentId]) ? all[studentId] : [];
    },

    markNotificationIdRead(studentId, notifId) {
      const all = readJSON(KEYS.NOTIFICATIONS_READ, {});
      const curr = Array.isArray(all[studentId]) ? all[studentId] : [];
      if (!curr.includes(notifId)) {
        all[studentId] = [...curr, notifId];
        writeJSON(KEYS.NOTIFICATIONS_READ, all);
      }
    },

    markAllNotificationsRead(studentId, notifIds = []) {
      const all = readJSON(KEYS.NOTIFICATIONS_READ, {});
      const curr = new Set(Array.isArray(all[studentId]) ? all[studentId] : []);
      notifIds.forEach((id) => curr.add(id));
      all[studentId] = Array.from(curr);
      writeJSON(KEYS.NOTIFICATIONS_READ, all);
      const anns = this.getAnnouncements().map((a) => {
        const readBy = Array.isArray(a.readBy) ? a.readBy : [];
        return readBy.includes(studentId) ? a : { ...a, readBy: [...readBy, studentId] };
      });
      writeJSON(KEYS.ANNOUNCEMENTS, anns);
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
    addInternship(studentId, { company, role, kind, status, appliedAt, deadline, notes }) {
      const all = readJSON(KEYS.INTERNSHIPS, []);
      const item = {
        id: `in_${Date.now()}`,
        studentId,
        company: (company || '').trim(),
        role: (role || '').trim(),
        kind: kind || 'Internship',
        status: status || 'Applied',
        appliedAt: appliedAt || new Date().toISOString(),
        deadline: deadline || null,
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

    /* ---------- Project Portfolio ---------- */
    getProjects(studentId) {
      return readJSON(KEYS.CAREER_PROJECTS, []).filter((p) => p.studentId === studentId);
    },
    addProject(studentId, { title, stack, status, repoUrl, summary }) {
      const all = readJSON(KEYS.CAREER_PROJECTS, []);
      const item = {
        id: `pj_${Date.now()}`,
        studentId,
        title: (title || '').trim(),
        stack: (stack || '').trim(),
        status: status || 'In Progress',
        repoUrl: (repoUrl || '').trim(),
        summary: (summary || '').trim(),
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.CAREER_PROJECTS, all);
      return item;
    },
    updateProject(projectId, updates) {
      const all = readJSON(KEYS.CAREER_PROJECTS, []).map((p) =>
        p.id === projectId ? { ...p, ...updates } : p
      );
      writeJSON(KEYS.CAREER_PROJECTS, all);
    },
    deleteProject(projectId) {
      writeJSON(KEYS.CAREER_PROJECTS, readJSON(KEYS.CAREER_PROJECTS, []).filter((p) => p.id !== projectId));
    },

    /* ---------- Skills Tracker ---------- */
    getSkills(studentId) {
      return readJSON(KEYS.CAREER_SKILLS, []).filter((s) => s.studentId === studentId);
    },
    addSkill(studentId, { name, level, category }) {
      const all = readJSON(KEYS.CAREER_SKILLS, []);
      const item = {
        id: `sk_${Date.now()}`,
        studentId,
        name: (name || '').trim(),
        level: level || 'Intermediate',
        category: (category || 'General').trim(),
      };
      all.unshift(item);
      writeJSON(KEYS.CAREER_SKILLS, all);
      return item;
    },
    updateSkill(skillId, updates) {
      writeJSON(
        KEYS.CAREER_SKILLS,
        readJSON(KEYS.CAREER_SKILLS, []).map((s) => (s.id === skillId ? { ...s, ...updates } : s))
      );
    },
    deleteSkill(skillId) {
      writeJSON(KEYS.CAREER_SKILLS, readJSON(KEYS.CAREER_SKILLS, []).filter((s) => s.id !== skillId));
    },

    /* ---------- Certificates ---------- */
    getCertificates(studentId) {
      return readJSON(KEYS.CAREER_CERTS, []).filter((c) => c.studentId === studentId);
    },
    addCertificate(studentId, { title, issuer, date, credentialId }) {
      const all = readJSON(KEYS.CAREER_CERTS, []);
      const item = {
        id: `ct_${Date.now()}`,
        studentId,
        title: (title || '').trim(),
        issuer: (issuer || '').trim(),
        date: date || todayKey(),
        credentialId: (credentialId || '').trim(),
      };
      all.unshift(item);
      writeJSON(KEYS.CAREER_CERTS, all);
      return item;
    },
    updateCertificate(certId, updates) {
      writeJSON(
        KEYS.CAREER_CERTS,
        readJSON(KEYS.CAREER_CERTS, []).map((c) => (c.id === certId ? { ...c, ...updates } : c))
      );
    },
    deleteCertificate(certId) {
      writeJSON(KEYS.CAREER_CERTS, readJSON(KEYS.CAREER_CERTS, []).filter((c) => c.id !== certId));
    },

    /* ---------- Interview & Placement Prep ---------- */
    getPrepTasks(studentId) {
      return readJSON(KEYS.PREP_TASKS, []).filter((t) => t.studentId === studentId);
    },
    addPrepTask(studentId, { track, title, dueDate }) {
      const all = readJSON(KEYS.PREP_TASKS, []);
      const item = {
        id: `pr_${Date.now()}`,
        studentId,
        track: track || 'DSA & Coding',
        title: (title || '').trim(),
        done: false,
        dueDate: dueDate || null,
      };
      all.unshift(item);
      writeJSON(KEYS.PREP_TASKS, all);
      return item;
    },
    togglePrepTask(taskId) {
      writeJSON(
        KEYS.PREP_TASKS,
        readJSON(KEYS.PREP_TASKS, []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t))
      );
    },
    deletePrepTask(taskId) {
      writeJSON(KEYS.PREP_TASKS, readJSON(KEYS.PREP_TASKS, []).filter((t) => t.id !== taskId));
    },

    /* ---------- Student Community ---------- */
    getStudyGroups() {
      return readJSON(KEYS.COMMUNITY_GROUPS, []);
    },
    createStudyGroup(studentId, { name, exam, libraryName, dailyTargetHours }) {
      const all = this.getStudyGroups();
      const item = {
        id: `grp_${Date.now()}`,
        name: (name || '').trim(),
        exam: (exam || 'General').trim(),
        libraryName: libraryName || 'Apex Study Hall',
        members: studentId ? [studentId] : [],
        activeFocusCount: 1,
        dailyTargetHours: Number(dailyTargetHours) || 4,
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.COMMUNITY_GROUPS, all);
      return item;
    },
    toggleGroupMembership(groupId, studentId) {
      let joined = false;
      const all = this.getStudyGroups().map((g) => {
        if (g.id !== groupId) return g;
        const members = Array.isArray(g.members) ? g.members : [];
        const has = members.includes(studentId);
        joined = !has;
        return {
          ...g,
          members: has ? members.filter((id) => id !== studentId) : [...members, studentId],
        };
      });
      writeJSON(KEYS.COMMUNITY_GROUPS, all);
      return joined;
    },
    joinGroupFocusSession(groupId) {
      const all = this.getStudyGroups().map((g) =>
        g.id === groupId ? { ...g, activeFocusCount: (g.activeFocusCount || 0) + 1 } : g
      );
      writeJSON(KEYS.COMMUNITY_GROUPS, all);
    },
    getCommunityPosts(room = 'ALL') {
      const all = readJSON(KEYS.COMMUNITY_POSTS, []);
      return room === 'ALL' ? all : all.filter((p) => p.room === room);
    },
    addCommunityPost(student, { room, message }) {
      const all = readJSON(KEYS.COMMUNITY_POSTS, []);
      const item = {
        id: `cp_${Date.now()}`,
        room: room || 'GATE CS Doubt Room',
        authorId: student.id,
        authorName: student.name,
        section: student.section,
        message: (message || '').trim(),
        createdAt: new Date().toISOString(),
        likes: 0,
        reported: false,
      };
      all.unshift(item);
      writeJSON(KEYS.COMMUNITY_POSTS, all);
      return item;
    },
    likeCommunityPost(postId) {
      const all = readJSON(KEYS.COMMUNITY_POSTS, []).map((p) =>
        p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p
      );
      writeJSON(KEYS.COMMUNITY_POSTS, all);
    },
    reportContent(studentId, { targetType, targetId, reason }) {
      const reports = readJSON(KEYS.MODERATION_REPORTS, []);
      const entry = {
        id: `rep_${Date.now()}`,
        studentId,
        targetType,
        targetId,
        reason: (reason || 'Inappropriate or off-topic content').trim(),
        createdAt: new Date().toISOString(),
      };
      reports.unshift(entry);
      writeJSON(KEYS.MODERATION_REPORTS, reports);
      if (targetType === 'post') {
        const posts = readJSON(KEYS.COMMUNITY_POSTS, []).map((p) =>
          p.id === targetId ? { ...p, reported: true } : p
        );
        writeJSON(KEYS.COMMUNITY_POSTS, posts);
      }
      return entry;
    },
    getModerationReports() {
      return readJSON(KEYS.MODERATION_REPORTS, []);
    },
    getSharedNotes() {
      return readJSON(KEYS.SHARED_NOTES, []);
    },
    shareVaultNoteToCommunity(student, vaultItem) {
      const all = readJSON(KEYS.SHARED_NOTES, []);
      const item = {
        id: `sn_${Date.now()}`,
        authorId: student.id,
        authorName: student.name,
        subject: vaultItem.subject || 'General',
        title: vaultItem.title,
        note: vaultItem.note,
        clones: 0,
        createdAt: new Date().toISOString(),
      };
      all.unshift(item);
      writeJSON(KEYS.SHARED_NOTES, all);
      return item;
    },
    cloneSharedNoteToVault(studentId, sharedNoteId) {
      const all = readJSON(KEYS.SHARED_NOTES, []);
      const target = all.find((n) => n.id === sharedNoteId);
      if (!target) return null;
      writeJSON(
        KEYS.SHARED_NOTES,
        all.map((n) => (n.id === sharedNoteId ? { ...n, clones: (n.clones || 0) + 1 } : n))
      );
      return this.addVaultNote(studentId, {
        subject: target.subject,
        category: 'Concept Note',
        tags: ['Community', target.subject],
        title: target.title,
        question: target.title,
        note: `${target.note} (Shared by ${target.authorName})`,
        reviewTag: 'Revise in 1d',
      });
    },
  };

  StudyPass.Store = Store;
})(window);
