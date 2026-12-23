(function (global) {
  'use strict';

  const StudyPass = (global.StudyPass = global.StudyPass || {});

  /**
   * API Adapter ready for your live Next.js + PostgreSQL/Prisma library software.
   * When CONFIG.USE_MOCK_API is false, calls go to CONFIG.API_BASE_URL with Bearer JWT.
   */
  const ApiClient = {
    async request(path, options = {}) {
      const { CONFIG } = StudyPass;
      if (CONFIG.USE_MOCK_API) {
        return { mocked: true, path, endpoint: `${CONFIG.API_BASE_URL}${path}` };
      }

      const token = global.localStorage.getItem('sp_jwt_token');
      const res = await global.fetch(`${CONFIG.API_BASE_URL}${path}`, {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `API Error (${res.status})`);
      return data;
    },

    endpoints: [
      { method: 'POST', path: '/auth/login', purpose: 'Student login & library tenant resolution' },
      { method: 'GET', path: '/library/info', purpose: 'Library name, timings, amenities, live occupancy' },
      { method: 'POST', path: '/checkin', purpose: 'Signed QR attendance check-in & Wi-Fi unlock' },
      { method: 'GET', path: '/seat/allotment', purpose: 'Read manager-allotted seat & shift' },
      { method: 'POST', path: '/sessions', purpose: 'Sync Focus Pomodoro minutes & streak' },
      { method: 'GET', path: '/news', purpose: 'Library notices + Exam/Career news feed' },
      { method: 'GET', path: '/leaderboard', purpose: 'Section & global study rankings' },
      { method: 'POST', path: '/feedback', purpose: 'Send student issue to library desk' },
    ],
  };

  StudyPass.ApiClient = ApiClient;
})(window);

