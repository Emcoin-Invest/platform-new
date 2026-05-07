import React, { useEffect } from 'react';
import { api } from '../api/client';
import { Card, LineChart, PieChart, fmt } from '../../investment_portal';
import { useQuery } from '../utils/reactQueryShim';
import { SkeletonCard } from './Skeleton';
import { trackPageView, trackEvent } from '../utils/analytics';

const PERF = [{m:"Nov",v:1820000},{m:"Dec",v:1895000},{m:"Jan",v:1780000},{m:"Feb",v:1940000},{m:"Mar",v:2010000},{m:"Apr",v:1975000},{m:"May",v:2087500}];

export default function ClientDashboardAPI() {
  const portfolioQuery = useQuery(['portfolio'], () => api.getPortfolio());
  // Analytics: track client dashboard view (Phase 7.3)
  useEffect(() => {
    try { trackPageView('/client/dashboard'); } catch {}
    try { trackEvent('View','ClientDashboard','/client/dashboard'); } catch {}
  }, []);
  useEffect(() => {
    try { trackPageView('/client/dashboard'); } catch {}
    try { trackEvent('View', 'ClientDashboard', '/client/dashboard'); } catch {}
  }, []);
  // Analytics: Track client dashboard exposure
  // 7.2.2: Persist portfolio snapshot to localStorage for offline fallback
  useEffect(() => {
    const port = portfolioQuery?.data?.portfolios?.[0];
    if (port) {
      try { localStorage.setItem('cached_portfolio_latest', JSON.stringify(port)); } catch {}
    }
  }, [portfolioQuery?.data]);
  // 7.3: Analytics for client dashboard view
  useEffect(() => {
    try {
      trackPageView('/client/dashboard');
      trackEvent('View','ClientDashboard','/client/dashboard');
    } catch {}
  }, []);
  // 7.2.2: Persist products list to localStorage
  useEffect(() => {
    (async () => {
      try {
        const prods = await api.getProducts();
        localStorage.setItem('cached_products', JSON.stringify(prods || []));
      } catch {
        // ignore storage errors
      }
    })();
  }, []);
  const dividendsQuery = useQuery(['dividends'], () => api.getDividends());
  const statementsQuery = useQuery(['statements'], () => api.getStatements());
  const requestsQuery = useQuery(['requests'], () => api.getRequests());

  if (portfolioQuery.isLoading || dividendsQuery.isLoading || statementsQuery.isLoading || requestsQuery.isLoading) {
    return (
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }
  if (portfolioQuery.error || dividendsQuery.error || statementsQuery.error || requestsQuery.error) {
    const err = (portfolioQuery.error?.message || dividendsQuery.error?.message || statementsQuery.error?.message || requestsQuery.error?.message) || 'Error';
    return <div className="p-6 text-center text-red-600">Error: {err}</div>;
  }

  const portfolio = portfolioQuery.data?.portfolios?.[0] || null;
  if (!portfolio) return <div className="p-6 text-center">No portfolio data available</div>;
  const dividends = dividendsQuery.data || [];
  const statements = statementsQuery.data || [];
  const requests = requestsQuery.data || [];

  const totalMV = portfolio.totalMV ?? 0;
  const totalGL = portfolio.totalGL ?? 0;
  const holdings = portfolio.holdings || [];
  const cashBal = holdings.find(h => h.product_id === 'p6')?.marketValue ?? 0;
  const totalDivs = dividends.reduce((s, d) => s + (d.amount || 0), 0);
  const alloc = holdings.map(h => ({ label: (h.product_name||'').split(' ')[0] || '?', value: h.marketValue || 0 }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Client Dashboard</h1>
        <span className="text-xs px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold">Live Portfolio</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
        <Card icon="💼" title="Portfolio Value" value={`AED ${fmt(totalMV)}`} accent/>
        <Card icon="💰" title="Cash Balance" value={`AED ${fmt(cashBal)}`} sub="Cash account"/>
        <Card icon="📈" title="Unrealized G/L" value={`AED ${fmt(totalGL)}`} />
        <Card icon="🎁" title="Total Dividends" value={`AED ${fmt(totalDivs)}`} sub="All time"/>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="font-semibold text-sm text-gray-700 mb-2">Portfolio Performance</div>
          <div className="text-2xl font-bold text-gray-900 mb-2">AED {fmt(totalMV)}</div>
          <LineChart data={PERF} />
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="font-semibold text-sm text-gray-700 mb-3">Asset Allocation</div>
          {alloc.length > 0 ? <PieChart data={alloc}/> : <div className="text-xs text-gray-400">No holdings</div>}
        </div>
      </div>
    </div>
  );
}
