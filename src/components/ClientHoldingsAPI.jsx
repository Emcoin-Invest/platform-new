import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { fmt } from '../../investment_portal';
import { SkeletonTable } from './Skeleton';

export default function ClientHoldingsAPI() {
  const [holdings, setHoldings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const portfolio = await api.getPortfolio();
        setHoldings(portfolio.portfolios?.[0]?.holdings || []);
        setError(null);
      } catch (e) {
        setError(e.message || 'Failed to load holdings');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <SkeletonTable />;
  if (error) return <div className="p-6 text-center text-red-600">Error: {error}</div>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Holdings</h1>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm" style={{minWidth:700}}>
          <thead><tr className="border-b border-gray-100 text-xs text-gray-400 uppercase"><th className="px-3 py-3 text-left">Product</th><th className="px-3 py-3 text-left">Class</th><th className="px-3 py-3 text-right">Qty</th><th className="px-3 py-3 text-right">Price</th><th className="px-3 py-3 text-right">Market Value</th></tr></thead>
          <tbody>
            {holdings.map(h => (
              <tr key={h.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-3 py-3 text-gray-800">{h.product_name}</td>
                <td className="px-3 py-3 text-right text-gray-500">{h.product_type || ''}</td>
                <td className="px-3 py-3 text-right">{fmt(h.quantity, 2)}</td>
                <td className="px-3 py-3 text-right">AED {fmt(h.price)}</td>
                <td className="px-3 py-3 text-right font-semibold">AED {fmt(h.marketValue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
