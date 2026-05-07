import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { fmt } from '../investment_portal';
import { trackPageView, trackEvent } from '../utils/analytics';
import { SkeletonTable } from './Skeleton';
import { notifyUser, requestNotificationPermission } from '../utils/notifications';
import { notifyUser, requestNotificationPermission } from '../utils/notifications';

export default function ClientStatementsAPI() {
  const [stmts, setStmts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.getStatements();
        // Expect data to be array of statements or an object with client-keyed map; normalize to array
        const arr = Array.isArray(data) ? data : (data?.stmts || data?.statements || []);
        setStmts(arr || []);
        // Trigger a notification if we have new statements (Phase 7.1)
        if ((arr || []).length > 0) {
          requestNotificationPermission().then(() => {
            notifyUser('New Statement', `Statement loaded: ${arr[0]?.title ?? ''}`);
          }).catch(() => {});
        }
        setError(null);
      } catch (e) {
        setError(e.message || 'Failed to load statements');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    try { trackPageView('/client/statements'); } catch {}
    try { trackEvent('View','ClientStatements','/client/statements'); } catch {}
  }, [stmts]);

  if (loading) return <SkeletonTable rows={3} />;
  // Phase 7.1: push notification for new statements on load if available
  try {
    if (stmts?.length > 0) {
      requestNotificationPermission().then(() => {
        notifyUser('New Statement', `Statement loaded: ${stmts[0]?.title || ''}`);
      }).catch(() => {});
    }
  } catch {}
  if (error) return <div className="p-6 text-center text-red-600">Error: {error}</div>;
  if (!stmts?.length) return <div className="p-6 text-center text-gray-400">No statements available.</div>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Statements</h1>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {stmts.map(s => (
          <div key={s.id} className={`flex items-center justify-between px-4 py-3.5 border-b border-gray-50 last:border-0`}>
            <div className="flex items-center gap-2">
              <span>📄</span>
              <div>
                <div className="text-sm text-gray-800">{s.title}</div>
                <div className="text-xs text-gray-400">{s.statement_date}</div>
              </div>
            </div>
            <a href={s.file_url} onClick={() => {
              try { trackEvent('Statements','Download', s.title); } catch {}
            }} target="_blank" rel="noreferrer" className="text-xs px-3 py-1.5 rounded-lg text-blue-700 border border-blue-200 hover:bg-blue-50">Download PDF</a>
          </div>
        ))}
      </div>
    </div>
  );
}
