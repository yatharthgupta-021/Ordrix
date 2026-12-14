import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquareWarning, Plus, Search, Star } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';
import PaginationBar from '../components/PaginationBar';
import Modal from '../components/Modal';

export default function SupportFeedbackPage() {
  const { showToast, refreshHealth } = useSqlSpy();

  const [cpData, setCpData] = useState({
    items: [],
    recentOrders: [],
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [cpPage, setCpPage] = useState(1);
  const [cpStatus, setCpStatus] = useState('ALL');
  const [cpSearch, setCpSearch] = useState('');
  const [cpModalOpen, setCpModalOpen] = useState(false);
  const [newComplaint, setNewComplaint] = useState({
    order_id: '',
    issue_type: 'LATE_DELIVERY',
    description: '',
  });

  const [fbData, setFbData] = useState({
    items: [],
    eligibleOrders: [],
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [fbPage, setFbPage] = useState(1);
  const [fbSearch, setFbSearch] = useState('');
  const [fbForm, setFbForm] = useState({
    order_id: '',
    rating: 5,
    delivery_rating: 5,
    comments: '',
  });
  const [fbError, setFbError] = useState(null);

  const loadComplaints = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(cpPage),
      limit: '15',
      status: cpStatus,
      search: cpSearch,
    });
    const res = await apiFetch(`/api/support/complaints?${qs.toString()}`);
    setCpData(res);
    if (res.recentOrders?.length > 0 && !newComplaint.order_id) {
      setNewComplaint((prev) => ({ ...prev, order_id: String(res.recentOrders[0].order_id) }));
    }
  }, [cpPage, cpStatus, cpSearch, newComplaint.order_id]);

  const loadFeedback = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(fbPage),
      limit: '15',
      search: fbSearch,
    });
    const res = await apiFetch(`/api/support/feedback?${qs.toString()}`);
    setFbData(res);
    if (res.eligibleOrders?.length > 0 && !fbForm.order_id) {
      setFbForm((prev) => ({ ...prev, order_id: String(res.eligibleOrders[0].order_id) }));
    }
  }, [fbPage, fbSearch, fbForm.order_id]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleFileComplaint = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/support/complaints', {
        method: 'POST',
        body: JSON.stringify({
          order_id: Number(newComplaint.order_id),
          issue_type: newComplaint.issue_type,
          description: newComplaint.description,
        }),
      });
      setCpModalOpen(false);
      setNewComplaint((prev) => ({ ...prev, description: '' }));
      showToast('Complaint logged in COMPLAINT table', 'success');
      await loadComplaints();
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateComplaintStatus = async (id, nextStatus) => {
    try {
      await apiFetch(`/api/support/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ complaint_status: nextStatus }),
      });
      showToast(
        nextStatus === 'RESOLVED'
          ? `Complaint #${id} RESOLVED (resolved_at stamped NOW())`
          : `Complaint #${id} → ${nextStatus}`,
        'success'
      );
      await loadComplaints();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    setFbError(null);
    try {
      const created = await apiFetch('/api/support/feedback', {
        method: 'POST',
        body: JSON.stringify({
          order_id: Number(fbForm.order_id),
          rating: Number(fbForm.rating),
          delivery_rating: Number(fbForm.delivery_rating),
          comments: fbForm.comments,
        }),
      });
      showToast(
        `Feedback saved! Trigger synced ${created.restaurant_name} rating → ★ ${created.updated_restaurant_rating}`,
        'success'
      );
      setFbForm((prev) => ({ ...prev, comments: '' }));
      await loadFeedback();
      refreshHealth();
    } catch (err) {
      setFbError(err.apiError || { message: err.message });
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
          Support & Ratings
        </h2>
        <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
          Ticket escalation queue and trigger-synced customer feedback ratings
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* LEFT: Complaints Queue */}
      <div className="xl:col-span-7 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-[#E8E7E2] dark:border-[#32353B] space-y-3 bg-[#FAFAF8] dark:bg-[#282A2E]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareWarning className="w-4 h-4 text-[#A63A3A]" />
              <h2 className="text-sm font-semibold">Complaints Resolution Queue</h2>
            </div>
            <button
              type="button"
              onClick={() => setCpModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> File Complaint
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setCpStatus(st);
                    setCpPage(1);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border ${
                    cpStatus === st
                      ? 'bg-[#202124] dark:bg-[#D97745] text-white border-[#202124] dark:border-[#D97745]'
                      : 'bg-white dark:bg-[#202124] text-[#737373] dark:text-[#9AA0A6] border-[#E8E7E2] dark:border-[#32353B]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cpSearch}
                onChange={(e) => {
                  setCpSearch(e.target.value);
                  setCpPage(1);
                }}
                placeholder="Search complaints..."
                className="pl-8 pr-2.5 py-1 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs"
              />
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] flex-1">
          {cpData.items.map((c) => (
            <div key={c.complaint_id} className="p-4 hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold">#{c.complaint_id}</span>
                  <span className="font-mono font-semibold text-[#758579]">Order #{c.order_id}</span>
                  <span className="px-2 py-0.5 rounded bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] font-mono text-[10px] font-semibold">
                    {c.issue_type}
                  </span>
                </div>
                <StatusPill status={c.complaint_status} />
              </div>

              <p>{c.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                <span className="font-mono">
                  {c.customer_name} • {c.restaurant_name} • Filed {c.created_at}
                  {c.resolved_at ? ` • Resolved ${c.resolved_at}` : ''}
                </span>
                <div className="flex items-center gap-1.5">
                  {c.complaint_status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() => updateComplaintStatus(c.complaint_id, 'IN_PROGRESS')}
                      className="px-2.5 py-1 rounded-md bg-[#FBF5E8] dark:bg-[#332B1D] text-[#94631F] dark:text-[#FCD34D] border border-[#ECDBB8] dark:border-[#524328] font-semibold"
                    >
                      Start Progress
                    </button>
                  )}
                  {c.complaint_status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() => updateComplaintStatus(c.complaint_id, 'RESOLVED')}
                      className="px-2.5 py-1 rounded-md bg-[#758579] text-white font-semibold hover:bg-[#647368]"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <PaginationBar
          page={cpData.page}
          limit={cpData.limit}
          total={cpData.total}
          totalPages={cpData.totalPages}
          onPageChange={setCpPage}
        />
      </div>

      {/* RIGHT: Feedback Submission & Trigger-Synced Ratings */}
      <div className="xl:col-span-5 space-y-5">
        <form
          onSubmit={handleSubmitFeedback}
          className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5 shadow-[0_1px_2px_rgba(32,33,36,0.04)] space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-[#D97745] fill-[#D97745]" />
              <h2 className="text-sm font-semibold">Submit Order Feedback</h2>
            </div>
            <span className="text-[10px] font-mono text-[#758579] bg-[#F1F4F2] dark:bg-[#222B25] border border-[#D3DDD6] dark:border-[#344238] px-2 py-0.5 rounded">
              trg_feedback_after_insert
            </span>
          </div>

          {fbError && (
            <div className="p-3 rounded-md bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] text-[#A63A3A] dark:text-[#FCA5A5] space-y-1">
              <div className="font-mono font-bold">
                {fbError.code} {fbError.errno ? `• errno ${fbError.errno}` : ''}
              </div>
              <div>{fbError.message}</div>
              {fbError.detail && <div className="font-mono text-[10px]">{fbError.detail}</div>}
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1">Delivered Order (UNIQUE order_id)</label>
            <select
              value={fbForm.order_id}
              onChange={(e) => setFbForm({ ...fbForm, order_id: e.target.value })}
              className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 py-2 bg-white dark:bg-[#282A2E]"
            >
              {fbData.eligibleOrders.map((o) => (
                <option key={o.order_id} value={o.order_id}>
                  #{o.order_id} — {o.restaurant_name} ({o.customer_name}){' '}
                  {o.has_feedback ? '[Already Rated — Tests UNIQUE]' : '[Unrated]'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Food Rating (1–5)</label>
              <select
                value={fbForm.rating}
                onChange={(e) => setFbForm({ ...fbForm, rating: Number(e.target.value) })}
                className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Delivery Rating (1–5)</label>
              <select
                value={fbForm.delivery_rating}
                onChange={(e) => setFbForm({ ...fbForm, delivery_rating: Number(e.target.value) })}
                className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Comments</label>
            <textarea
              rows={2}
              value={fbForm.comments}
              onChange={(e) => setFbForm({ ...fbForm, comments: e.target.value })}
              placeholder="Share food & delivery quality notes..."
              className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-[#202124] dark:bg-[#D97745] hover:bg-[#2C2E33] text-white font-semibold"
          >
            Submit Feedback & Sync Restaurant Rating
          </button>
        </form>

        {/* Feedback Ledger */}
        <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] overflow-hidden">
          <div className="p-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] flex items-center justify-between gap-2 bg-[#FAFAF8] dark:bg-[#282A2E]">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
              Submitted Feedback Ledger
            </h3>
            <input
              type="text"
              value={fbSearch}
              onChange={(e) => {
                setFbSearch(e.target.value);
                setFbPage(1);
              }}
              placeholder="Search feedback..."
              className="px-2.5 py-1 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs w-40"
            />
          </div>

          <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] max-h-[420px] overflow-y-auto">
            {fbData.items.map((f) => (
              <div key={f.feedback_id} className="p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">
                    Order #{f.order_id} • {f.restaurant_name}
                  </span>
                  <span className="font-mono font-semibold text-[#D97745]">
                    Food {f.rating}★ / Deliv {f.delivery_rating}★
                  </span>
                </div>
                <p className="text-[#737373] dark:text-[#9AA0A6]">{f.comments}</p>
                <div className="font-mono text-[10px] text-[#8F8F8B]">
                  {f.customer_name} • Avg Restaurant Rating now ★ {f.restaurant_rating} •{' '}
                  {f.submitted_at}
                </div>
              </div>
            ))}
          </div>

          <PaginationBar
            page={fbData.page}
            limit={fbData.limit}
            total={fbData.total}
            totalPages={fbData.totalPages}
            onPageChange={setFbPage}
          />
        </div>
      </div>

      {/* File Complaint Modal */}
      <Modal
        isOpen={cpModalOpen}
        onClose={() => setCpModalOpen(false)}
        title="File New Support Complaint"
      >
        <form onSubmit={handleFileComplaint} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Order</label>
            <select
              value={newComplaint.order_id}
              onChange={(e) => setNewComplaint({ ...newComplaint, order_id: e.target.value })}
              className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-2"
            >
              {cpData.recentOrders.map((o) => (
                <option key={o.order_id} value={o.order_id}>
                  #{o.order_id} — {o.customer_name} ({o.restaurant_name}) [{o.order_status}]
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Issue Type</label>
            <select
              value={newComplaint.issue_type}
              onChange={(e) => setNewComplaint({ ...newComplaint, issue_type: e.target.value })}
              className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-2 font-mono"
            >
              <option value="WRONG_ADDRESS">WRONG_ADDRESS</option>
              <option value="LATE_DELIVERY">LATE_DELIVERY</option>
              <option value="DELAY_ALERT">DELAY_ALERT</option>
              <option value="PAYMENT_ISSUE">PAYMENT_ISSUE</option>
              <option value="MISSING_ITEM">MISSING_ITEM</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={newComplaint.description}
              onChange={(e) => setNewComplaint({ ...newComplaint, description: e.target.value })}
              placeholder="Describe the incident details..."
              className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCpModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[#E8E7E2] dark:border-[#32353B] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white font-semibold"
            >
              Create Ticket
            </button>
          </div>
        </form>
      </Modal>
      </div>
    </div>
  );
}
