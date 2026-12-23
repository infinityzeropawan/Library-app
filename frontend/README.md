# StudyPass — Multi-Library Student Companion (Vanilla HTML / CSS / JS)

A flagship, mobile-first **Student App** built to plug straight into your existing **Next.js + PostgreSQL + Prisma** library software across multiple partner libraries. Runs directly by opening [index.html](file:///home/pawan/Desktop/library%20app/frontend/index.html) or serving over HTTP.

## Folder Structure (Organized by Functionality)
```text
frontend/
├── index.html                   # App shell, dynamic library header, 5-tab bottom nav, CDN scripts
├── styles.css                   # Dark Navy/Gold + Light themes, animations, charts, confetti
├── README.md
└── js/
    ├── config.js                # Multi-library seed data, CONFIG, 24 quiz questions, badges
    ├── api.js                   # ApiClient REST adapter mapped to Next.js /api/mobile/* endpoints
    ├── store.js                 # Store module wrapping all localStorage reads/writes
    ├── utils.js                 # Pure formatters, 7-day heatmap, sparklines, Web Audio AmbientAudio
    ├── components.js            # SVG icons, avatars, bar charts, Library Info modal, confetti unlock
    ├── router.js                # Hash router (#login, #home, #scan, #timer, #leaderboard, #profile, #quiz, #updates, #register)
    ├── app.js                   # Bootstrap, dynamic library header, theme toggle, notifications
    └── features/
        ├── login.js             # Student sign-in + 1-click Demo launchers
        ├── home.js              # Library Info strip, Dream Card countdown, 7-day chart, Live Study Buddies, Goals, News
        ├── register.js          # Multi-library registration form + REG-<timestamp> confirmation
        ├── scan.js              # QR check-in (html5-qrcode + fallback), Library Wi-Fi, Allotted Seat pass, Offline queue
        ├── timer.js             # Task-linked Pomodoro + Custom timer + Web Audio Ambient Soundscapes + subject stats
        ├── leaderboard.js       # My Section, All Sections drill-down, Top 10, Quiz XP, Podium, 🔥/👏 Kudos
        ├── quiz.js              # 4-category Quiz Arena (15s timer, animations, XP & badge unlocks)
        ├── updates.js           # News & Library Updates feed (Library Notices, Exam & Career News, Saved bookmarks)
        └── profile.js           # Study Passport, Mock Score Tracker, Flashcards Vault, Fee Receipts, Alumni Mode, API card
```

## Connecting to Your Live Library Software
1. Open [js/config.js](file:///home/pawan/Desktop/library%20app/frontend/js/config.js) and set `CONFIG.API_BASE_URL` and `CONFIG.USE_MOCK_API = false`.
2. Wire `StudyPass.Store` methods in [js/store.js](file:///home/pawan/Desktop/library%20app/frontend/js/store.js) to `StudyPass.ApiClient.request(...)` (see the endpoint map in [js/api.js](file:///home/pawan/Desktop/library%20app/frontend/js/api.js) and inside the **Profile** screen).
