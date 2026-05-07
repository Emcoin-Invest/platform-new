import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { fmt } from '../investment_portal';
import { notifyUser, requestNotificationPermission } from '../utils/notifications';
import { trackEvent } from '../utils/analytics';
import { SkeletonCard } from './Skeleton';

const REQUEST_TYPES = ["General Inquiry","Subscription Inquiry","Redemption Inquiry","Withdrawal Inquiry","Document Request","Support Request"];

export default function ClientRequestsAPI() {
  const [requests, setRequests] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ type: "General Inquiry", product_id: "", amount: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // load existing requests and products
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [reqs, prods] = await Promise.all([api.getRequests(), api.getProducts()]);
        setRequests(reqs || []);
        setProducts(prods || []);
        setError(null);
      } catch (e) {
        setError(e.message || 'Failed to load requests');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const submit = async () => {
    if (!form.message?.trim()) return;
    try {
      const payload = {
        type: form.type,
        product_id: form.product_id || null,
        amount: form.amount ? parseFloat(form.amount) : null,
        message: form.message,
      };
      const res = await api.createRequest(payload);
      if (res) {
        // Analytics: track create request
        try { trackEvent('Requests', 'Create', form.type); } catch {}
        setRequests(p => [...p, res]);
        // Notify user about new request submission
        try {
          await requestNotificationPermission();
          notifyUser('New Request', `Your request (${payload.type}) has been submitted.`);
        } catch {}
        setForm({ type: "General Inquiry", product_id: "", amount: "", message: "" });
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <SkeletonCard />;
  if (error) return <div className="p-6 text-center text-red-600">Error: {error}</div>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Service Requests</h1>
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="font-semibold text-sm text-gray-700 mb-3">Submit New Request</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Request Type</label>
            <select value={form.type} onChange={e=>setForm(p=>({...p, type:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-1">
              {REQUEST_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Related Product (optional)</label>
            <select value={form.product_id} onChange={e=>setForm(p=>({...p,product_id:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-1">
              <option value="">None</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Amount (optional)</label>
            <input value={form.amount} onChange={e => setForm(p => ({...p, amount: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-1" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-gray-500">Message</label>
            <textarea value={form.message} onChange={e => setForm(p => ({...p, message: e.target.value }))} rows={3} className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-1" placeholder="Describe your request..."></textarea>
          </div>
        </div>
        <div className="mt-3">
          <button onClick={submit} className="px-4 py-2 rounded-lg text-white" style={{background:'#1B2E52'}}>Submit</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="font-semibold text-sm text-gray-700 mb-3">Requests</div>
          {requests.length === 0 ? (
            <div className="text-xs text-gray-400">No requests yet.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {requests.map(r => (
                <div key={r.id} className="flex justify-between items-center px-3 py-2 border border-gray-100 rounded-md">
                  <div className="text-xs text-gray-700">{r.request_type}</div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
