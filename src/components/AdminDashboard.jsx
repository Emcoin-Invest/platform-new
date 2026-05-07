import React, { useState, useEffect } from 'react';
import { SkeletonCard } from './Skeleton';
import { trackEvent, trackPageView } from '../utils/analytics';
import { api } from '../api/client';
import { Card, LineChart, PieChart, fmt } from '../investment_portal'; // reuse UI helpers

const PERF = [{m:"Nov",v:1820000},{m:"Dec",v:1895000},{m:"Jan",v:1780000},{m:"Feb",v:1940000},{m:"Mar",v:2010000},{m:"Apr",v:1975000},{m:"May",v:2087500}];

export default function AdminDashboard({ appState }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await api.getAdminClients();
        setClients(data || []);
        setError(null);
      } catch (err) {
        setError(err.message || 'Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };
    loadData();
    try { trackPageView('/admin/dashboard'); trackEvent('View','AdminDashboard','Loaded'); } catch {}
  }, []);

  if (loading) {
    return (
      <div className="p-6 grid grid-cols-2 md:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }
  if (error) return <div className="p-6 text-center text-red-600">Error: {error}</div>;

  const totalAUM = clients.reduce((sum, c) => sum + (c.total_mv || 0), 0);
  const aumPerClient = clients.map(c => ({ label: c.client_code || 'N/A', value: c.total_mv || 0 }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
        <span className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 font-semibold">Production</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        <Card icon="💼" title="Total AUM" value={`AED ${fmt(totalAUM)}`} accent/>
        <Card icon="👥" title="Total Clients" value={clients.length} sub="Active clients"/>
        <Card icon="📋" title="Pending" value="0" sub="Needs action"/>
        <Card icon="🗂️" title="Products" value="0"/>
        <Card icon="📄" title="Statements" value={clients.length}/>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="font-semibold text-sm text-gray-700 mb-2">AUM Trend (6M)</div>
          <LineChart data={PERF.map(d => ({...d, v: d.v * 3.2}))} color="#1B2E52"/>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="font-semibold text-sm text-gray-700 mb-3">AUM by Client</div>
          {aumPerClient.length > 0 ? <PieChart data={aumPerClient}/> : <div className="text-xs text-gray-400">No data</div>}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="font-semibold text-sm text-gray-700 mb-3">Client Breakdown</div>
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-400 border-b border-gray-100">
            <tr>
              <th className="pb-2 text-left">Client</th>
              <th className="pb-2 text-left">Code</th>
              <th className="pb-2 text-left">Risk</th>
              <th className="pb-2 text-right">Portfolio Value</th>
              <th className="pb-2 text-right">G/L</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id} className="border-b border-gray-50">
                <td className="py-2 font-medium text-gray-800">{c.full_name || c.client_name || 'N/A'}</td>
                <td className="py-2 text-gray-500">{c.client_code || 'N/A'}</td>
                <td className="py-2 text-gray-500">{c.risk_profile || 'N/A'}</td>
                <td className="py-2 text-right font-semibold">AED {fmt(c.total_mv || 0)}</td>
                <td className={`py-2 text-right font-semibold ${((c.total_gl||0) >= 0) ? 'text-green-600' : 'text-red-500'}`}>
                  {((c.total_gl||0) >= 0) ? '+' : ''}{fmt(c.total_gl||0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
