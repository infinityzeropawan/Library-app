(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  const CONFIG = {
    APP_NAME: 'StudyPass',
    API_BASE_URL: 'https://api.yourlibrarysoftware.com/api/mobile',
    USE_MOCK_API: true,
    SEED_VERSION: 6,
    SECTIONS: ['CSE-A', 'CSE-B', 'IT-A', 'ECE-A'],
    YEARS: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate / Exam Prep'],
    TIME_SLOTS: ['Morning (6AM–12PM)', 'Afternoon (12PM–6PM)', 'Evening (6PM–11PM)', 'Full Day'],
    SEAT_IDS: [
      'A-01', 'A-02', 'A-03', 'A-04',
      'A-05', 'A-06', 'A-07', 'A-08',
      'A-09', 'A-10', 'A-11', 'A-12',
      'B-01', 'B-02', 'B-03', 'B-04',
    ],
    QR_ROTATE_SECONDS: 60,
    QR_VALID_WINDOW_MS: 2 * 60 * 1000,
    DUPLICATE_CHECKIN_MINUTES: 30,
    ATTENDANCE_BONUS_MINUTES: 10,
    QUIZ_SECONDS_PER_QUESTION: 15,
    QUIZ_XP_PER_CORRECT: 20,
    DEFAULT_DAILY_TARGET_MINUTES: 240,
    DEFAULT_WEEKLY_TARGET_MINUTES: 1680, // 28h/week
    TIMER_PRESETS: [
      { key: 'focus', label: 'Focus', minutes: 25 },
      { key: 'short', label: 'Short Break', minutes: 5 },
      { key: 'long', label: 'Long Break', minutes: 15 },
    ],
    AMBIENT_SOUNDS: [
      { key: 'off', label: 'Off', desc: 'Silent mode' },
      { key: 'brown', label: 'Library Hum', desc: 'Warm low-frequency focus sound' },
      { key: 'rain', label: 'Soft Rain', desc: 'Gentle rain ambience' },
      { key: 'white', label: 'White Noise', desc: 'Blocks background chatter' },
    ],
    BADGES: [
      { id: 'b1', icon: 'flame', label: '7-Day Streak', desc: 'Studied 7 days in a row', check: (s) => s.streak >= 7 },
      { id: 'b2', icon: 'clock', label: '20h Scholar', desc: 'Logged 20+ study hours', check: (s) => s.totalMinutes >= 1200 },
      { id: 'b3', icon: 'qr', label: 'Verified Regular', desc: '5+ verified library check-ins', check: (_s, visits) => visits >= 5 },
      { id: 'b4', icon: 'trophy', label: 'Quiz Ace', desc: 'Earned 200+ Quiz XP', check: (s) => s.quizXP >= 200 },
      { id: 'b5', icon: 'shield', label: '50h Deep Work', desc: 'Logged 50+ study hours', check: (s) => s.totalMinutes >= 3000 },
      { id: 'b6', icon: 'star', label: 'Alumni Mentor', desc: 'Switched to Alumni Mentor mode', check: (s) => Boolean(s.isAlumni) },
    ],
    CAREER_ALERTS: [
      { id: 'ca1', title: 'Summer Tech Internship Cohort 2027', tag: 'Internship', deadline: 'Closes in 6 days', track: 'Coding' },
      { id: 'ca2', title: 'SSC CGL & State PSC Combined Mock Drive', tag: 'Exam Alert', deadline: 'This Sunday', track: 'SSC' },
      { id: 'ca3', title: 'GATE CS & IT Official Syllabus Checklist', tag: 'Resource', deadline: 'Updated', track: 'GATE' },
      { id: 'ca4', title: 'Alumni Referral Board: 4 Junior Dev Openings', tag: 'Career', deadline: 'Active', track: 'All' },
    ],

    /* --- Career & Research Track Options --- */
    RESEARCH_TRACKS: ['Computer Science', 'Electronics & Comm.', 'Civil Engineering', 'Mechanical Engineering', 'Commerce & Mgmt', 'Arts & Humanities', 'Law', 'Medical & Life Sciences'],
    CAREER_TRACKS: ['SDE / Software Engineering', 'Data Science & AI', 'Govt Exam (SSC / UPSC / State)', 'Banking PO & Finance', 'GATE / ESE / IES', 'CAT / MBA Admissions', 'Design & UX', 'Research / PhD', 'Defense / SSC JE'],

    /* --- Engagement / Retention Config --- */
    DAILY_CHECKIN_REWARD_XP: 25,
    DAILY_CHECKIN_STREAK_BONUS: 50,
    STREAK_FREEZE_COST_XP: 100,
    STREAK_FREEZE_MAX: 2,

    /* --- Extended Badges (Career / Research / Retention) --- */
    EXTENDED_BADGES: [
      { id: 'b7', icon: 'book', label: 'First Research Paper', desc: 'Logged 1 research paper in your vault', check: (_s, ctx) => (ctx.researchCount || 0) >= 1 },
      { id: 'b8', icon: 'briefcase', label: 'Internship Ready', desc: 'Tracked 2+ internship applications', check: (_s, ctx) => (ctx.internshipCount || 0) >= 2 },
      { id: 'b9', icon: 'rocket', label: 'Resume Complete', desc: 'Built your resume profile', check: (_s, ctx) => Boolean(ctx.resumeComplete) },
      { id: 'b10', icon: 'target', label: 'Career Focused', desc: 'Set 3+ career goals', check: (_s, ctx) => (ctx.careerGoalCount || 0) >= 3 },
      { id: 'b11', icon: 'flame', label: '30-Day Streak Society', desc: '30-day study streak', check: (s) => s.streak >= 30 },
      { id: 'b12', icon: 'star', label: 'Alumni Legacy', desc: 'Alumni mentor with 90+ day streak', check: (s) => Boolean(s.isAlumni) && s.streak >= 90 },
      { id: 'b13', icon: 'shield', label: 'Streak Guardian', desc: 'Used a streak freeze to save your run', check: (_s, ctx) => Boolean(ctx.streakFreezeUsed) },
    ],
  };

  const LIBRARIES = [
    {
      id: 'LIB-STUDYHALL-01',
      code: 'APEX01',
      name: 'Apex Study Hall & Reading Room',
      shortName: 'Apex Study Hall',
      city: 'Mukherjee Nagar, Delhi',
      address: '2nd Floor, Batra Cinema Complex, Delhi 110009',
      timings: '6:00 AM – 11:30 PM (Open All 7 Days)',
      deskPhone: '+91 98100 44210',
      wifiSsid: 'ApexHall_5G_Member',
      wifiPass: 'APEX-FOCUS-2026',
      crowdLevel: 'Quiet',
      occupiedSeats: 26,
      totalSeats: 40,
      amenities: ['Dual 5G Wi-Fi', 'Silent AC Pods', 'Personal Lockers', 'RO Hot/Cold Water', 'Power Backup', 'CCTV Security'],
      rules: 'Keep phones on silent, avoid calls inside Quiet Zone, and scan QR on entry & exit.',
    },
    {
      id: 'LIB-SCHOLARS-02',
      code: 'SCH02',
      name: 'Scholars Den Co-Study Library',
      shortName: 'Scholars Den',
      city: 'Sector 62, Noida',
      address: 'Plot B-14, Institutional Area, Sector 62, Noida',
      timings: '6:30 AM – 11:00 PM (Mon–Sun)',
      deskPhone: '+91 98711 22904',
      wifiSsid: 'ScholarsDen_Pro_5G',
      wifiPass: 'DEN-STUDY-99',
      crowdLevel: 'Moderate',
      occupiedSeats: 31,
      totalSeats: 45,
      amenities: ['Ergonomic Chairs', '200 Mbps Fiber', 'Coffee Counter', 'Discussion Cabin', 'Power at Every Desk'],
      rules: 'Discussion allowed only in Cabin B. Book seats before 9 AM for full-day slots.',
    },
    {
      id: 'LIB-VIDYA-03',
      code: 'VID03',
      name: 'Vidya Aspire Library & Focus Hub',
      shortName: 'Vidya Aspire',
      city: 'Rajeev Gandhi Nagar, Kota',
      address: '3rd Floor, Coral Park Road, Kota 324005',
      timings: '5:30 AM – 12:00 AM (24x7 Exam Season)',
      deskPhone: '+91 97840 11820',
      wifiSsid: 'VidyaAspire_Member',
      wifiPass: 'VIDYA-2026',
      crowdLevel: 'Quiet',
      occupiedSeats: 19,
      totalSeats: 36,
      amenities: ['24x7 Exam Access', 'Individual Desk Lamps', 'Locker Cabinets', 'Weekly Mock Tests', 'Quiet AC Hall'],
      rules: 'Check out when leaving for more than 45 minutes so waiting students can use empty desks.',
    },
  ];

  const QUESTIONS = {
    Aptitude: [
      { id: 'apt1', examCategory: 'SSC CGL', topic: 'Time & Distance', prompt: 'A train 150m long passes a pole in 15 seconds. What is its speed in km/h?', options: ['32 km/h', '36 km/h', '40 km/h', '45 km/h'], answer: 1, explanation: 'Speed = 150m / 15s = 10 m/s. Multiply by 18/5 to get 36 km/h.' },
      { id: 'apt2', examCategory: 'SSC CGL', topic: 'Simple Interest', prompt: 'If a sum doubles in 8 years at simple interest, what is the annual interest rate?', options: ['10%', '12.5%', '15%', '8%'], answer: 1, explanation: 'SI = P in 8 years, so R = (100 * P) / (P * 8) = 12.5% per annum.' },
      { id: 'apt3', examCategory: 'GATE CS', topic: 'Percentages', prompt: '20% of a number is 45. What is 60% of the same number?', options: ['90', '120', '135', '150'], answer: 2, explanation: 'Since 60% is 3 times 20%, 60% of the number = 3 × 45 = 135.' },
      { id: 'apt4', examCategory: 'SSC CGL', topic: 'Time & Work', prompt: 'A and B can finish a task in 12 days and 18 days. Working together, how many days?', options: ['7.2 days', '6.5 days', '8 days', '10 days'], answer: 0, explanation: 'Combined rate = 1/12 + 1/18 = 5/36 per day, so 36/5 = 7.2 days.' },
      { id: 'apt5', examCategory: 'GATE CS', topic: 'Averages', prompt: 'The average of five consecutive odd numbers is 27. What is the largest number?', options: ['29', '31', '33', '35'], answer: 1, explanation: 'Middle number is 27, so the five consecutive odd numbers are 23, 25, 27, 29, 31.' },
      { id: 'apt6', examCategory: 'SSC CGL', topic: 'Profit & Loss', prompt: 'An item bought for ₹800 is sold at 15% profit. What is the selling price?', options: ['₹880', '₹900', '₹920', '₹940'], answer: 2, explanation: '15% of 800 = 120. Selling price = 800 + 120 = ₹920.' },
    ],
    Reasoning: [
      { id: 'rea1', examCategory: 'SSC CGL', topic: 'Number Series', prompt: 'Find the next number in the series: 3, 7, 15, 31, 63, ?', options: ['95', '115', '127', '131'], answer: 2, explanation: 'Each term follows (prev × 2) + 1: 63 × 2 + 1 = 127.' },
      { id: 'rea2', examCategory: 'SSC CGL', topic: 'Coding-Decoding', prompt: 'If STUDY is coded as TUVEZ, how is PASS coded?', options: ['QBTT', 'QBRR', 'OBTT', 'QCUT'], answer: 0, explanation: 'Each letter shifts +1 forward: P→Q, A→B, S→T, S→T.' },
      { id: 'rea3', examCategory: 'UPSC Prelims', topic: 'Blood Relations', prompt: 'Pointing to a photo, Rahul says "He is the only son of my mother\'s father." Who is he?', options: ['Uncle', 'Brother', 'Cousin', 'Grandfather'], answer: 0, explanation: 'Mother\'s father is maternal grandfather; his only son is maternal uncle.' },
      { id: 'rea4', examCategory: 'GATE CS', topic: 'Odd One Out', prompt: 'Which shape does NOT belong with the others?', options: ['Triangle', 'Square', 'Circle', 'Cube'], answer: 3, explanation: 'Cube is 3D whereas Triangle, Square, and Circle are 2D figures.' },
      { id: 'rea5', examCategory: 'UPSC Prelims', topic: 'Direction Sense', prompt: 'A person walks 5 km North, turns East for 3 km, then South for 5 km. Distance from start?', options: ['3 km', '5 km', '8 km', '13 km'], answer: 0, explanation: 'North and South 5 km legs cancel out, leaving 3 km East of origin.' },
      { id: 'rea6', examCategory: 'SSC CGL', topic: 'Analogies', prompt: 'Complete the analogy: Book : Pages :: Library : ?', options: ['Ink', 'Students', 'Chairs', 'Desk'], answer: 1, explanation: 'A book holds pages, while a study library serves students.' },
    ],
    'General Knowledge': [
      { id: 'gk1', examCategory: 'UPSC Prelims', topic: 'Indian Polity', prompt: 'Which Article of the Indian Constitution deals with the Election Commission?', options: ['Article 280', 'Article 324', 'Article 352', 'Article 148'], answer: 1, explanation: 'Article 324 vests superintendence and control of elections in the Election Commission.' },
      { id: 'gk2', examCategory: 'UPSC Prelims', topic: 'Space & Astronomy', prompt: 'Which planet in our solar system has the highest number of known moons?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 1, explanation: 'Saturn leads with over 140 confirmed natural satellites.' },
      { id: 'gk3', examCategory: 'SSC CGL', topic: 'Modern History', prompt: 'Who was a first-year recipient of the Bharat Ratna award in 1954?', options: ['C. Rajagopalachari', 'Jawaharlal Nehru', 'Indira Gandhi', 'A.P.J. Abdul Kalam'], answer: 0, explanation: 'C. Rajagopalachari, S. Radhakrishnan, and C.V. Raman received the inaugural 1954 Bharat Ratna.' },
      { id: 'gk4', examCategory: 'SSC CGL', topic: 'Physics', prompt: 'What is the SI unit of electrical resistance?', options: ['Watt', 'Volt', 'Ohm', 'Ampere'], answer: 2, explanation: 'Electrical resistance R = V / I is measured in Ohms (Ω).' },
      { id: 'gk5', examCategory: 'UPSC Prelims', topic: 'Indian Geography', prompt: 'Which river is known as the "Sorrow of Bihar"?', options: ['Gandak', 'Kosi', 'Son', 'Damodar'], answer: 1, explanation: 'The Kosi river frequently shifts course and triggers floods across northern Bihar.' },
      { id: 'gk6', examCategory: 'UPSC Prelims', topic: 'Governance & Acts', prompt: 'In which year was the Right to Information (RTI) Act enacted in India?', options: ['2002', '2005', '2008', '2010'], answer: 1, explanation: 'The RTI Act came into force in October 2005 to promote transparency.' },
    ],
    'Coding Basics': [
      { id: 'cod1', examCategory: 'GATE CS', topic: 'Algorithms', prompt: 'What is the time complexity of binary search on a sorted array of size n?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, explanation: 'Each comparison halves the remaining search space, giving O(log n) worst-case time.' },
      { id: 'cod2', examCategory: 'GATE CS', topic: 'Data Structures', prompt: 'Which data structure follows LIFO (Last In, First Out)?', options: ['Queue', 'Stack', 'Linked List', 'Hash Table'], answer: 1, explanation: 'A Stack pushes and pops from the same top end (LIFO).' },
      { id: 'cod3', examCategory: 'Coding & Aptitude', topic: 'JavaScript', prompt: 'In JavaScript, what does `typeof null` return?', options: ['"null"', '"undefined"', '"object"', '"boolean"'], answer: 2, explanation: 'Due to a historic JS type-tag specification quirk, `typeof null === "object"`.' },
      { id: 'cod4', examCategory: 'Coding & Aptitude', topic: 'Web & HTTP', prompt: 'Which HTTP status code represents "Created"?', options: ['200', '201', '204', '301'], answer: 1, explanation: '201 Created indicates a request succeeded and created a new resource.' },
      { id: 'cod5', examCategory: 'GATE CS', topic: 'DBMS & SQL', prompt: 'Which SQL clause filters grouped rows after `GROUP BY`?', options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'], answer: 2, explanation: 'WHERE filters individual rows before grouping; HAVING filters groups created by GROUP BY.' },
      { id: 'cod6', examCategory: 'Coding & Aptitude', topic: 'Browser Storage', prompt: 'What does `localStorage.setItem("k", JSON.stringify(obj))` store?', options: ['A binary blob', 'A JSON string', 'An object reference', 'A cookie'], answer: 1, explanation: 'localStorage persists key-value pairs strictly as UTF-16 strings.' },
    ],
  };

  const MOCK_EXAMS = [
    {
      id: 'mock_gate_cs',
      title: 'GATE CS Mini Mock',
      examCategory: 'GATE CS',
      durationMinutes: 10,
      questionCount: 8,
      description: 'Core algorithms, DBMS, Aptitude & Logic mixed paper.',
    },
    {
      id: 'mock_ssc_cgl',
      title: 'SSC CGL Quant & Reasoning',
      examCategory: 'SSC CGL',
      durationMinutes: 8,
      questionCount: 8,
      description: 'Speed test on Arithmetic, Series, Analogy & Static GK.',
    },
    {
      id: 'mock_upsc_gs',
      title: 'UPSC Prelims CSAT + GS',
      examCategory: 'UPSC Prelims',
      durationMinutes: 8,
      questionCount: 6,
      description: 'Polity, Geography, Acts & Direction Reasoning.',
    },
    {
      id: 'mock_all_india',
      title: 'All-Subject Grand Challenge',
      examCategory: 'All Exams',
      durationMinutes: 12,
      questionCount: 12,
      description: 'Comprehensive timed mock covering all 4 disciplines.',
    },
  ];

  function buildSeedData() {
    const now = Date.now();
    const dayMs = 86400000;
    const isoDaysAgo = (d, hour = 10) => {
      const dt = new Date(now - d * dayMs);
      dt.setHours(hour, 15, 0, 0);
      return dt.toISOString();
    };
    const dateKeyDaysAgo = (d) => new Date(now - d * dayMs).toISOString().slice(0, 10);
    const futureDateKey = (days) => new Date(now + days * dayMs).toISOString().slice(0, 10);

    const roster = [
      ['Rahul Verma', 'CSE-A', '3rd Year', 'GATE CS 2027', 1845, 240, 14, 'approved', 98, 0],
      ['Priya Singh', 'CSE-A', '3rd Year', 'GATE CS Top 100', 2520, 380, 21, 'approved', 98, 0],
      ['Aman Gupta', 'CSE-A', '4th Year', 'Full Stack Placement', 2310, 310, 18, 'approved', 45, 0],
      ['Neha Yadav', 'CSE-A', '3rd Year', 'UPSC CSE Prelims', 2080, 260, 15, 'approved', 160, 0],
      ['Vikas Maurya', 'CSE-A', '2nd Year', 'DSA & CP Specialist', 1690, 180, 11, 'approved', 120, 0],
      ['Sana Khan', 'CSE-A', '4th Year', 'Product Analyst Prep', 1520, 200, 9, 'approved', 60, 0],
      ['Rohit Mishra', 'CSE-A', '2nd Year', 'Backend Engineer', 1310, 140, 7, 'approved', 80, 0],
      ['Ananya Sharma', 'CSE-A', '1st Year', 'C++ Fundamentals', 980, 120, 5, 'approved', 75, 0],

      ['Karan Patel', 'CSE-B', '4th Year', 'SDE-1 Interviews', 2440, 340, 19, 'approved', 40, 0],
      ['Meera Nair', 'CSE-B', '3rd Year', 'CAT 99+ Percentile', 2190, 290, 16, 'approved', 110, 1],
      ['Arjun Mehta', 'CSE-B', '3rd Year', 'Cloud & DevOps', 1880, 220, 12, 'approved', 90, 1],
      ['Divya Joshi', 'CSE-B', '2nd Year', 'Java Spring Boot', 1640, 190, 10, 'approved', 100, 0],
      ['Siddharth Rao', 'CSE-B', '4th Year', 'AI/ML Research', 1490, 210, 8, 'approved', 55, 1],
      ['Pooja Verma', 'CSE-B', '2nd Year', 'Frontend UI Craft', 1240, 150, 6, 'approved', 70, 0],
      ['Harsh Vardhan', 'CSE-B', '1st Year', 'Web Foundations', 890, 100, 4, 'approved', 85, 0],
      ['Nikhil Bansal', 'CSE-B', '3rd Year', 'System Design', 1410, 160, 7, 'approved', 95, 1],

      ['Ishita Roy', 'IT-A', '4th Year', 'Data Engineering', 2390, 320, 20, 'approved', 50, 0],
      ['Aditya Tiwari', 'IT-A', '3rd Year', 'Cybersecurity Track', 2010, 270, 13, 'approved', 105, 0],
      ['Kavya Menon', 'IT-A', '3rd Year', 'Banking PO & Quant', 1820, 230, 12, 'approved', 88, 2],
      ['Rohan Kulkarni', 'IT-A', '2nd Year', 'React & TypeScript', 1530, 175, 9, 'approved', 92, 0],
      ['Shruti Das', 'IT-A', '4th Year', 'GRE & MS Prep', 1380, 195, 8, 'approved', 64, 0],
      ['Manish Chauhan', 'IT-A', '2nd Year', 'Python Automation', 1120, 130, 6, 'approved', 78, 2],
      ['Tanvi Saxena', 'IT-A', '1st Year', 'Discrete Math', 940, 110, 5, 'approved', 82, 0],
      ['Varun Sinha', 'IT-A', '3rd Year', 'SQL & Analytics', 1290, 145, 6, 'approved', 99, 0],

      ['Deepak Yadav', 'ECE-A', '4th Year', 'VLSI & Embedded', 2270, 300, 17, 'approved', 52, 0],
      ['Sneha Iyer', 'ECE-A', '3rd Year', 'GATE ECE', 1990, 250, 14, 'approved', 98, 2],
      ['Gaurav Saini', 'ECE-A', '3rd Year', 'SSC JE Technical', 1710, 210, 11, 'approved', 115, 0],
      ['Ritika Kapoor', 'ECE-A', '2nd Year', 'Signal Processing', 1460, 165, 9, 'approved', 84, 0],
      ['Pranav Deshmukh', 'ECE-A', '4th Year', 'Robotics & ROS', 1320, 180, 7, 'approved', 62, 0],
      ['Nandini Bose', 'ECE-A', '2nd Year', 'C & Microcontrollers', 1070, 140, 5, 'approved', 76, 0],
      ['Abhishek Jain', 'ECE-A', '1st Year', 'Engineering Physics', 840, 90, 3, 'approved', 90, 0],
      ['Yash Malhotra', 'CSE-A', '2nd Year', 'Competitive Coding', 0, 0, 0, 'pending', 120, 0],
      ['Aarti Kumari', 'IT-A', '3rd Year', 'UPSC GS Foundation', 0, 0, 0, 'pending', 140, 1],
    ];

    const students = roster.map((r, i) => ({
      id: `stu_${i + 1}`,
      libraryId: LIBRARIES[r[9]].id,
      name: r[0],
      rollNo: `23${r[1].replace('-', '')}${String(101 + i)}`,
      email: `${r[0].toLowerCase().replace(/\s+/g, '.')}@studypass.edu`,
      phone: `98${String(10000000 + i * 13579).slice(0, 8)}`,
      pin: '1234',
      section: r[1],
      year: r[2],
      goal: r[3],
      examDate: futureDateKey(r[8]),
      status: r[7],
      regId: `REG-${1730000000 + i * 412}`,
      totalMinutes: r[4],
      quizXP: r[5],
      streak: r[6],
      bestStreak: Math.max(r[6], r[6] + 4),
      lastStudyDate: r[6] > 0 ? dateKeyDaysAgo(0) : null,
      seat: r[7] === 'approved' ? CONFIG.SEAT_IDS[i % CONFIG.SEAT_IDS.length] : 'Pending',
      shift: r[7] === 'approved' ? CONFIG.TIME_SLOTS[i % CONFIG.TIME_SLOTS.length] : 'Pending',
      planName: 'Monthly Pro + 5G Wi-Fi',
      planDaysLeft: 18 - (i % 10),
      kudos: { fire: (i * 3) % 11 + 2, clap: (i * 2) % 9 + 1 },
      isAlumni: false,
      createdAt: isoDaysAgo(25 - (i % 20)),
    }));

    const attendance = [
      { id: 'att_1', studentId: 'stu_1', libraryId: LIBRARIES[0].id, checkIn: isoDaysAgo(2, 8), checkOut: isoDaysAgo(2, 12), minutes: 240, verified: true, pendingSync: false },
      { id: 'att_2', studentId: 'stu_1', libraryId: LIBRARIES[0].id, checkIn: isoDaysAgo(1, 9), checkOut: isoDaysAgo(1, 13), minutes: 225, verified: true, pendingSync: false },
      { id: 'att_3', studentId: 'stu_2', libraryId: LIBRARIES[0].id, checkIn: isoDaysAgo(0, 7), checkOut: isoDaysAgo(0, 11), minutes: 250, verified: true, pendingSync: false },
      { id: 'att_4', studentId: 'stu_9', libraryId: LIBRARIES[0].id, checkIn: isoDaysAgo(0, 8), checkOut: null, minutes: 0, verified: true, pendingSync: false },
      { id: 'att_5', studentId: 'stu_17', libraryId: LIBRARIES[0].id, checkIn: isoDaysAgo(0, 10), checkOut: isoDaysAgo(0, 13), minutes: 180, verified: true, pendingSync: false },
    ];

    // 7-day realistic study history for Rahul Verma so charts look rich immediately
    const sessions = [
      { id: 'ses_1', studentId: 'stu_1', minutes: 50, type: 'focus', subject: 'Coding & DSA', taskTitle: 'Binary Search & Graphs', startedAt: isoDaysAgo(0, 9), endedAt: isoDaysAgo(0, 10) },
      { id: 'ses_2', studentId: 'stu_1', minutes: 45, type: 'focus', subject: 'Aptitude', taskTitle: 'Solve 50 Quant MCQs', startedAt: isoDaysAgo(0, 11), endedAt: isoDaysAgo(0, 12) },
      { id: 'ses_3', studentId: 'stu_1', minutes: 160, type: 'focus', subject: 'Core CS', taskTitle: 'DBMS Normalization', startedAt: isoDaysAgo(1, 10), endedAt: isoDaysAgo(1, 13) },
      { id: 'ses_4', studentId: 'stu_1', minutes: 195, type: 'focus', subject: 'Coding & DSA', taskTitle: 'Dynamic Programming Set', startedAt: isoDaysAgo(2, 9), endedAt: isoDaysAgo(2, 12) },
      { id: 'ses_5', studentId: 'stu_1', minutes: 130, type: 'focus', subject: 'Aptitude', taskTitle: 'Mock Paper Review', startedAt: isoDaysAgo(3, 15), endedAt: isoDaysAgo(3, 17) },
      { id: 'ses_6', studentId: 'stu_1', minutes: 210, type: 'focus', subject: 'Core CS', taskTitle: 'OS Deadlocks & Paging', startedAt: isoDaysAgo(4, 10), endedAt: isoDaysAgo(4, 13) },
      { id: 'ses_7', studentId: 'stu_1', minutes: 110, type: 'focus', subject: 'Revision', taskTitle: 'Flashcards & Mistakes', startedAt: isoDaysAgo(5, 16), endedAt: isoDaysAgo(5, 18) },
      { id: 'ses_8', studentId: 'stu_1', minutes: 175, type: 'focus', subject: 'Coding & DSA', taskTitle: 'Trees & Heaps', startedAt: isoDaysAgo(6, 9), endedAt: isoDaysAgo(6, 12) },
      { id: 'ses_9', studentId: 'stu_2', minutes: 90, type: 'focus', subject: 'Core CS', taskTitle: 'OS Scheduling', startedAt: isoDaysAgo(0, 8), endedAt: isoDaysAgo(0, 10) },
      { id: 'ses_10', studentId: 'stu_3', minutes: 60, type: 'focus', subject: 'System Design', taskTitle: 'Caching & Queues', startedAt: isoDaysAgo(1, 14), endedAt: isoDaysAgo(1, 15) },
    ];

    const announcements = [
      {
        id: 'ann_1',
        category: 'library',
        libraryId: LIBRARIES[0].id,
        title: 'Silent Zone & Dual 5G Wi-Fi Upgraded',
        message: 'Floor 2 Quiet Hall now runs on ApexHall_5G_Member. Scan the rotating gate QR when arriving to unlock credentials.',
        audience: 'All',
        priority: 'urgent',
        createdAt: isoDaysAgo(0, 8),
        readBy: [],
        bookmarkedBy: [],
      },
      {
        id: 'ann_2',
        category: 'news',
        libraryId: 'ALL',
        title: 'GATE 2027 & SSC CGL Official Calendar Released',
        message: 'Check revised exam windows, syllabus weightage shifts, and free Sunday All-India Mock Test schedule inside Quiz Arena.',
        audience: 'All',
        priority: 'urgent',
        createdAt: isoDaysAgo(0, 9),
        readBy: [],
        bookmarkedBy: ['stu_1'],
      },
      {
        id: 'ann_3',
        category: 'library',
        libraryId: LIBRARIES[0].id,
        title: 'CSE-A Weekly Mock Test & Doubt Clinic',
        message: 'Sunday 10:00 AM aptitude + coding sprint in Reading Room B. Top 3 earn 150 bonus XP.',
        audience: 'CSE-A',
        priority: 'normal',
        createdAt: isoDaysAgo(1, 16),
        readBy: [],
        bookmarkedBy: [],
      },
      {
        id: 'ann_4',
        category: 'news',
        libraryId: 'ALL',
        title: 'Off-Campus SDE & Analyst Hiring Drive (2026/27 Batch)',
        message: '4 partner companies opened referrals for StudyPass Alumni & Final-Year scholars. Keep your Study Passport updated.',
        audience: 'All',
        priority: 'normal',
        createdAt: isoDaysAgo(2, 11),
        readBy: [],
        bookmarkedBy: [],
      },
      {
        id: 'ann_5',
        category: 'library',
        libraryId: LIBRARIES[0].id,
        title: 'Extended Library Hours During Exam Month',
        message: 'Your reading room stays open until 11:30 PM all week. Scan the gate QR on arrival to verify your allotted desk.',
        audience: 'All',
        priority: 'normal',
        createdAt: isoDaysAgo(3, 12),
        readBy: ['stu_1'],
        bookmarkedBy: [],
      },
    ];

    const quizResults = [
      {
        id: 'qr_1',
        studentId: 'stu_1',
        category: 'Coding Basics',
        examCategory: 'GATE CS',
        mode: 'topic',
        score: 5,
        total: 6,
        accuracy: 83,
        avgSpeedSec: 8,
        weakTopics: ['JavaScript'],
        xp: 100,
        completedAt: isoDaysAgo(1, 18),
      },
    ];

    const goals = [
      { id: 'g1', studentId: 'stu_1', subject: 'Core CS', text: 'DBMS Normalization & Indexing', done: true },
      { id: 'g2', studentId: 'stu_1', subject: 'Aptitude', text: 'Solve 50 Quant & Aptitude MCQs', done: true },
      { id: 'g3', studentId: 'stu_1', subject: 'Coding & DSA', text: 'Binary Search & Graph Practice', done: false },
      { id: 'g4', studentId: 'stu_1', subject: 'Revision', text: 'Review Flashcards in Vault', done: false },
    ];

    const vault = [
      {
        id: 'v1',
        studentId: 'stu_1',
        subject: 'Coding Basics',
        category: 'Q&A Flashcard',
        tags: ['Algorithms', 'DSA'],
        title: 'Binary Search Midpoint Formula',
        question: 'Why compute mid as left + Math.floor((right - left) / 2)?',
        note: 'Use mid = left + Math.floor((right - left) / 2) to prevent integer overflow and verify loop invariant l <= r.',
        reviewTag: 'Revise in 1d',
        nextReviewDate: dateKeyDaysAgo(0),
        reminderOn: true,
        isDifficult: false,
        masteredCount: 1,
        createdAt: isoDaysAgo(1, 17),
      },
      {
        id: 'v2',
        studentId: 'stu_1',
        subject: 'Polity',
        category: 'Concept Note',
        tags: ['UPSC', 'Articles'],
        title: 'Constitutional Bodies Articles',
        question: 'Which Articles cover Finance Commission, Election Commission, and CAG?',
        note: 'Art 280 Finance Commission · Art 324 Election Commission · Art 148 CAG.',
        reviewTag: 'Revise in 7d',
        nextReviewDate: futureDateKey(4),
        reminderOn: false,
        isDifficult: false,
        masteredCount: 2,
        createdAt: isoDaysAgo(4, 15),
      },
      {
        id: 'v3',
        studentId: 'stu_1',
        subject: 'SQL & DBMS',
        category: 'Difficult Question',
        tags: ['GATE CS', 'SQL'],
        title: 'WHERE vs HAVING Clause',
        question: 'What is the difference between SQL WHERE and HAVING clauses?',
        note: 'WHERE filters individual rows before GROUP BY; HAVING filters grouped aggregates after GROUP BY.',
        reviewTag: 'Revise in 1d',
        nextReviewDate: dateKeyDaysAgo(0),
        reminderOn: true,
        isDifficult: true,
        masteredCount: 0,
        createdAt: isoDaysAgo(2, 14),
      },
      {
        id: 'v4',
        studentId: 'stu_1',
        subject: 'Aptitude',
        category: 'Formula',
        tags: ['Speed', 'Quant'],
        title: 'Relative Speed & Train Crossing',
        question: 'How do you convert m/s into km/h quickly?',
        note: 'Multiply m/s by 18/5 to get km/h; multiply km/h by 5/18 to get m/s.',
        reviewTag: 'Revise in 1d',
        nextReviewDate: dateKeyDaysAgo(0),
        reminderOn: true,
        isDifficult: false,
        masteredCount: 0,
        createdAt: isoDaysAgo(1, 10),
      },
    ];

    const revisionHistory = [
      { id: 'rh_1', studentId: 'stu_1', noteId: 'v1', title: 'Binary Search Midpoint Formula', subject: 'Coding Basics', outcome: 'Reviewed · Extended to 7d', reviewedAt: isoDaysAgo(1, 19) },
      { id: 'rh_2', studentId: 'stu_1', noteId: 'v2', title: 'Constitutional Bodies Articles', subject: 'Polity', outcome: 'Mastered · Extended to 7d', reviewedAt: isoDaysAgo(2, 16) },
    ];

    const mockTests = [
      { id: 'mt_1', studentId: 'stu_1', title: 'GATE CS Full Mock #1', score: 54, maxScore: 100, date: dateKeyDaysAgo(14) },
      { id: 'mt_2', studentId: 'stu_1', title: 'GATE CS Full Mock #2', score: 61, maxScore: 100, date: dateKeyDaysAgo(7) },
      { id: 'mt_3', studentId: 'stu_1', title: 'GATE CS Full Mock #3', score: 68, maxScore: 100, date: dateKeyDaysAgo(2) },
    ];

    const seatBookings = [
      { id: 'bk_1', libraryId: LIBRARIES[0].id, seatId: 'A-01', studentId: 'stu_1', slot: CONFIG.TIME_SLOTS[0], date: dateKeyDaysAgo(0), createdAt: isoDaysAgo(0, 7) },
      { id: 'bk_2', libraryId: LIBRARIES[0].id, seatId: 'A-02', studentId: 'stu_2', slot: CONFIG.TIME_SLOTS[0], date: dateKeyDaysAgo(0), createdAt: isoDaysAgo(0, 7) },
      { id: 'bk_3', libraryId: LIBRARIES[0].id, seatId: 'A-05', studentId: 'stu_9', slot: CONFIG.TIME_SLOTS[3], date: dateKeyDaysAgo(0), createdAt: isoDaysAgo(0, 8) },
      { id: 'bk_4', libraryId: LIBRARIES[0].id, seatId: 'B-02', studentId: 'stu_17', slot: CONFIG.TIME_SLOTS[1], date: dateKeyDaysAgo(0), createdAt: isoDaysAgo(0, 9) },
    ];

    const feedback = [
      { id: 'fb_1', studentId: 'stu_2', category: 'Wi-Fi / Power', message: 'Power socket near Seat A-03 feels loose, please check.', status: 'open', createdAt: isoDaysAgo(1, 12) },
    ];

    const receipts = [
      { id: 'rec_1', studentId: 'stu_1', month: 'December 2026', plan: 'Monthly Pro + 5G Wi-Fi', amount: '₹1,500', status: 'Paid' },
      { id: 'rec_2', studentId: 'stu_1', month: 'November 2026', plan: 'Monthly Pro + 5G Wi-Fi', amount: '₹1,500', status: 'Paid' },
    ];

    return {
      libraries: LIBRARIES,
      students,
      attendance,
      sessions,
      announcements,
      quizResults,
      goals,
      vault,
      revisionHistory,
      mockTests,
      seatBookings,
      feedback,
      receipts,
      currentUser: 'stu_1',
    };
  }

  StudyPass.CONFIG = CONFIG;
  StudyPass.LIBRARIES = LIBRARIES;
  StudyPass.QUESTIONS = QUESTIONS;
  StudyPass.MOCK_EXAMS = MOCK_EXAMS;
  StudyPass.buildSeedData = buildSeedData;
})(window);
