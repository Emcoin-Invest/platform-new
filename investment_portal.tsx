import React, { useState, useEffect } from 'react';
import { api } from './src/api/client';
import ErrorBoundary from './src/components/ErrorBoundary';
import AdminDashboard from './src/components/AdminDashboard';
import { ReactQueryProvider } from './src/providers/ReactQueryProvider';
import { trackEvent, trackPageView } from './src/utils/analytics';
import { requestNotificationPermission, notifyUser } from './src/utils/notifications';

export async function requestNotificationPermission() {
  // Lightweight wrapper to be used by the app and other modules
  if (!('Notification' in window)) return 'denied';
  const current = Notification.permission;
  if (current === 'granted' || current === 'denied') return current;
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch {
    return 'denied';
  }
}
import ClientDashboardAPI from './src/components/ClientDashboardAPI';
import ClientHoldingsAPI from './src/components/ClientHoldingsAPI';
import ClientStatementsAPI from './src/components/ClientStatementsAPI';
import ClientRequestsAPI from './src/components/ClientRequestsAPI';

// Lightweight, self-contained UI helpers (kept minimal for clarity)
export const fmt = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export function Card({ title, value, sub, accent, icon }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between">
        <div className="text-xs text-gray-400 font-medium uppercase tracking-wide">{title}</div>
        {icon && <span className="text-lg opacity-40">{icon}</span>}
      </div>
      <div className={`text-xl font-bold mt-1 ${accent ? 'text-yellow-600' : 'text-gray-900'}`}>{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export function LineChart({ data, color = '#B8974A' }) {
  // Simple inline sparkline-like chart (very lightweight)
  const vals = data?.map(d => d.v) || [];
  if (!vals.length) return <svg width="100%" height={40} viewBox="0 0 100 40"></svg>;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const w = 100, h = 40, pad = 2;
  const points = vals.map((v, i) => {
    const x = pad + (i / Math.max(vals.length - 1, 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / Math.max((max - min), 1)) * (h - pad * 2);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={40}>
      <polyline fill="none" stroke={color} strokeWidth="2" points={points} />
      <polyline fill="url(#grad)" stroke="none" points={points + ` ${w-2},${h-2} 2,${h-2}`} />
    </svg>
  );
}

export function PieChart({ data = [] }) {
  // Minimal pie representation (not a real chart, placeholder for UI coherence)
  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <svg width={110} height={110} viewBox="0 0 100 100">
        {data.map((d, i) => (
          <circle key={i} cx={50} cy={50} r={40} fill="none" stroke={['#1B2E52','#B8974A','#4A7FC1'][i % 3]} strokeWidth={data.length ? 80 * (d.value / total) : 0} strokeDasharray={`${Math.max(0, (d.value / total) * 2 * Math.PI * 40)} 9999`} strokeDashoffset={0} />
        ))}
      </svg>
      <div>
        {data.map((d, idx) => (
          <div key={idx} style={{ fontSize: 12, color: '#555' }}>{d.label}: {d.value?.toFixed ? d.value.toFixed(0) : d.value}</div>
        ))}
      </div>
    </div>
  );
}

// Admin/Client app bootstrap
export default function App() {
  // 7.2.3: Offline Mode indicator state
  const [isOnline, setIsOnline] = React.useState(true);
  React.useEffect(() => {
    const update = () => setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  // PWA Service Worker registration (Phase 5 groundwork)
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
          .then(() => { /* registered */ })
          .catch(() => { /* failed */ });
      });
    }
  }, []);
  const [authUser, setAuthUser] = useState(null);
  const [appState, setAppState] = useState({ data: { portfolio: { portfolios: [{ holdings: [] }] }, products: [], statements: [], requests: [], dividends: [] } });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [clientView, setClientView] = useState('dashboard');
  const [isOnline, setIsOnline] = React.useState(true);
  React.useEffect(() => {
    const update = () => setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  // Simple login flow (token storage handled by API client in login)
  const login = async (email, password) => {
    try {
      const res = await api.login(email, password);
      if (res?.accessToken) {
        const user = res.user || { id: 'u1', full_name: email.split('@')[0], role: 'admin' };
        setAuthUser(user);
        try { trackEvent('Auth','Login', user.role || 'admin'); } catch {}
        return true;
      }
      setError('Invalid credentials');
      return false;
    } catch (e) {
      setError('Login failed');
      return false;
    }
  };

  // Minimal Login form
  const Login = ({ onLogin }) => {
    const [email, setEmail] = useState('admin@demo.com');
    const [password, setPassword] = useState('Admin@123');
    const [err, setErr] = useState(null);
    const submit = async (e) => {
      e.preventDefault();
      const ok = await onLogin(email, password);
      if (!ok) setErr('Login failed');
    };
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#F4F6F9' }}>
        <form onSubmit={submit} className="bg-white p-6 rounded shadow-md" style={{ width: 360 }}>
          <h2 className="text-lg font-semibold mb-4">Login</h2>
          {err && <div className="text-xs text-red-600 mb-2">{err}</div>}
          <div className="mb-3">
            <label className="block text-xs mb-1">Email</label>
            <input aria-label="Email" className="w-full border rounded px-3 py-2" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="mb-3">
            <label className="block text-xs mb-1">Password</label>
            <input aria-label="Password" type="password" className="w-full border rounded px-3 py-2" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button className="w-full bg-blue-600 text-white py-2 rounded" type="submit">Sign in</button>
        </form>
      </div>
    );
  };

  // Admin: show AdminDashboardAPI, else render Client API-driven pages
  const AdminContent = () => (
    <div className="p-4">
      <AdminDashboard appState={appState} />
    </div>
  );

  // Client-specific rendering (Phase 2)
  const ClientArea = () => (
    <div className="p-4">
      <div className="flex gap-2 mb-3">
        <button className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700" onClick={()=>setClientView('dashboard')}>Dashboard</button>
        <button className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700" onClick={()=>setClientView('holdings')}>Holdings</button>
      </div>
      {clientView === 'dashboard' && <ClientDashboardAPI />}
      {clientView === 'holdings' && <ClientHoldingsAPI />}
      {clientView === 'statements' && <ClientStatementsAPI />}
      {clientView === 'requests' && <ClientRequestsAPI />}
    </div>
  );

  return (
    <ErrorBoundary>
      {!isOnline && (
        <div style={{position:'fixed', top:0, left:0, right:0, zIndex:9999}} className="bg-yellow-400 text-black text-sm text-center p-1">
          You are offline. Showing cached data.
        </div>
      )}
      <React.Fragment>
        <ReactQueryProvider>
          {authUser ? (
            authUser.role === 'admin' ? (
              <AdminContent />
            ) : (
              <ClientArea />
            )
          ) : (
            <Login onLogin={login} />
          )}
        </ReactQueryProvider>
      </React.Fragment>
    </ErrorBoundary>
  );
}
