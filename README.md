OpenCode Investment Portal — API-Driven Frontend

Overview
- The frontend has been migrated to API-driven data sources. AdminDashboard is powered by AdminDashboardAPI.jsx, and client-facing pages pull data via a centralized API client.
- Error handling is provided by an ErrorBoundary wrapper to prevent full-page crashes.
- JWT-based authentication with automatic token refresh is wired into the API client.

Prerequisites
- Node.js and npm/yarn installed
- Backend server available at http://localhost:5000/api

How to run (local development)
1) Install dependencies
   npm install
   # or yarn install

2) Configure API base URL (optional)
- By default the frontend uses http://localhost:5000/api. If you need to override it (e.g., staging), set the environment variable REACT_APP_API_BASE_URL to the base API URL (without the /api suffix).
   - On Unix-like systems: export REACT_APP_API_BASE_URL=http://localhost:5000/api
   - On Windows (PowerShell): $env:REACT_APP_API_BASE_URL = http://localhost:5000/api

3) Start the frontend
   npm run start
   # or yarn start

4) Validate login and flows
- Open http://localhost:3000 (or the configured port)
- Login with a valid admin or client account (as per your backend seeds or real data)
- Navigate Admin Dashboard and Client pages to verify API-driven data rendering

Notes
- The codebase uses a centralized API client at src/api/client.js.
- Frontend routes will render admin vs client UIs based on the logged-in user's role.
- The Admin Dashboard UI is provided by AdminDashboardAPI.jsx and consumes the admin endpoint /admin/clients.

Endpoints used (example)
- POST /api/auth/login
- POST /api/auth/refresh
- GET /api/admin/clients
- GET /api/products
- GET /api/portfolios/me
- GET /api/statements/me
- GET /api/dividends/me
- GET /api/requests/me
- POST /api/requests

Commit messages (if you push):
- API: Centralized ApiClient and AdminDashboardAPI implementation
- UX: ErrorBoundary integration and API-driven UI
- Docs: README/QA_PLAN updates

## Phase 4-6: Production Readiness and Advanced Features

Phase 4: Production readiness steps have been completed. Phase 5 and Phase 6 are planned next and will include caching, skeleton loaders, PWA, Dockerization, and CI/CD enhancements.

Phase 4 details included in the actions and tests added earlier. See patches and docs for details.

## Phase 3 Recap
- (Kept for reference) AdminDashboard as the single source of truth for Admin data, Client pages API-driven, and tests seeded.

- ClientDashboardAPI: عرض المحفظة والإحصائيات الخاصة بالعميل
- ClientHoldingsAPI: عرض الحيازات وتفاصيلها
- ClientStatementsAPI: عرض كشوف الحساب
- ClientRequestsAPI: إدارة الطلبات وإنشاؤها من الواجهة

التشغيل
- تأكد من تشغيل Backend أولاً ثم Frontend
- تسجيل الدخول كعميل: client1@demo.com / Client@123
- في صفحة العميل، استخدم الأزرار الإضافية (Dashboard, Holdings, Statements, Requests) للتنقل بين الواجهات API-driven

اختبارات الوحدة
- تشغيل الاختبارات: npm test
- ستحصل على تغطية لـ Admin و Client على حد سواء، بما في ذلك ClientStatementsAPI و ClientRequestsAPI

هيكل المشروع مع Phase 3
src/
├── api/client.js
├── components/
│   ├── AdminDashboardAPI.jsx
│   ├── ClientDashboardAPI.jsx
│   ├── ClientHoldingsAPI.jsx
│   ├── ClientStatementsAPI.jsx
│   ├── ClientRequestsAPI.jsx
│   ├── ClientStatementsAPI.jsx
│   ├── ClientRequestsAPI.jsx
│   └── ErrorBoundary.jsx
├── __tests__/
└── investment_portal.tsx
