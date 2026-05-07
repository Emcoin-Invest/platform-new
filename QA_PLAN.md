QA Plan: End-to-end API-driven frontend

Scope
- Verify the frontend is fully driven by backend APIs, with AdminDashboard powered by AdminDashboardAPI.jsx and client-facing pages consuming api client.
- Ensure ErrorBoundary handles runtime errors gracefully.

Prerequisites
- Backend server running on http://localhost:5000 with endpoints:
  - /api/auth/login, /api/auth/refresh, /api/products, /api/portfolios/me, /api/statements/me, /api/dividends/me, /api/requests/me, /api/requests, /api/admin/clients
- Frontend app dependencies installed

Steps

- Deliverables
- QA pass confirm: AdminDashboardUI renders with API data, client pages render with API data, ErrorBoundary guards, and token refresh is wired.
- Any issues found should be logged with precise file/line references for quick remediation.
- QA pass confirm: AdminDashboardUI renders with API data, client pages render with API data, ErrorBoundary guards, and token refresh is wired.
- Any issues found should be logged with precise file/line references for quick remediation.
