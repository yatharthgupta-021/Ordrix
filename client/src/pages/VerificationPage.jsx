import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';
import PaginationBar from '../components/PaginationBar';

function haversineMetersClient(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function VerificationPage() {
  const { showToast, refreshHealth } = useSqlSpy();

  const [data, setData] = useState({
    kpis: { totalVerified: 0, matchedCount: 0, mismatchCount: 0, missingOtpCount: 0 },
    mismatches: [],
    unverified: [],
    items: [],
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedTrackingId, setSelectedTrackingId] = useState('');
  const [otpCode, setOtpCode] = useState('4821');
  const [proofUrl, setProofUrl] = useState('https://cdn.ordrix.local/proof/live-handoff.jpg');
  const [dropLat, setDropLat] = useState('13.001200');
  const [dropLng, setDropLng] = useState('80.256500');
  const [submitting, setSubmitting] = useState(false);

  const loadVerification = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
      status: statusFilter,
    });
    const res = await apiFetch(`/api/verification?${qs.toString()}`);
    setData(res);
    if (res.unverified.length > 0 && !selectedTrackingId) {
      const first = res.unverified[0];
      setSelectedTrackingId(String(first.tracking_id));
      setDropLat(String(first.intended_lat));
      setDropLng(String(first.intended_lng));
    }
  }, [page, limit, search, statusFilter, selectedTrackingId]);

  useEffect(() => {
    loadVerification();
  }, [loadVerification]);

  const activeCandidate = useMemo(
    () => data.unverified.find((u) => String(u.tracking_id) === String(selectedTrackingId)),
    [data.unverified, selectedTrackingId]
  );

  const previewDrift = useMemo(() => {
    if (!activeCandidate) return 0;
    return haversineMetersClient(
      activeCandidate.intended_lat,
      activeCandidate.intended_lng,
      Number(dropLat),
      Number(dropLng)
    );
  }, [activeCandidate, dropLat, dropLng]);

  const previewMismatch = previewDrift > 100 || !otpCode.trim();

  const applyPreset = (type) => {
    if (!activeCandidate) return;
    const baseLat = Number(activeCandidate.intended_lat);
    const baseLng = Number(activeCandidate.intended_lng);
    if (type === 'accurate') {
      setDropLat((baseLat + 0.0001).toFixed(6));
      setDropLng((baseLng + 0.00009).toFixed(6));
      setOtpCode(String(Math.floor(1000 + Math.random() * 9000)));
    } else {
      setDropLat((baseLat + 0.0024).toFixed(6));
      setDropLng((baseLng + 0.0017).toFixed(6));
      setOtpCode('');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!selectedTrackingId) {
      showToast('Select an unverified tracking record first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/verification/verify', {
        method: 'POST',
        body: JSON.stringify({
          tracking_id: Number(selectedTrackingId),
          otp_code: otpCode.trim() || null,
          proof_photo_url: proofUrl,
          delivered_lat: Number(dropLat),
          delivered_lng: Number(dropLng),
        }),
      });
      showToast(
        `Verification #${res.verification.verification_id}: ${res.verification.address_match_status} (${res.drift_meters}m drift)`,
        res.verification.address_match_status === 'MISMATCH' ? 'error' : 'success'
      );
      setSelectedTrackingId('');
      await loadVerification();
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalate = async (verificationId) => {
    try {
      const cp = await apiFetch(`/api/verification/${verificationId}/escalate`, {
        method: 'POST',
      });
      showToast(`Escalated to WRONG_ADDRESS Complaint #${cp.complaint_id}`, 'success');
      await loadVerification();
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
          Geo-Fence Guard
        </h2>
        <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
          Haversine drop-coordinate verification, OTP enforcement, and wrong-address escalation
        </p>
      </div>

      {/* Unified KPI Strip */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#E8E7E2] dark:divide-[#32353B]">
        <div className="p-4">
          <div className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
            Total Verified Drops
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums">
            {data.kpis.totalVerified}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
            Geo-Fence Matched
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#2E6B4E] dark:text-[#6EE7B7]">
            {data.kpis.matchedCount}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
            Mismatch Incidents
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#A63A3A] dark:text-[#FCA5A5]">
            {data.kpis.mismatchCount}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
            Missing OTP Handoffs
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#94631F] dark:text-[#FCD34D]">
            {data.kpis.missingOtpCount}
          </div>
        </div>
      </div>

      {/* Verify Form + Forensic Mismatch Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleVerify}
          className="lg:col-span-5 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D97745]" />
            <h3 className="text-[14px] font-semibold">Verify Delivery Drop</h3>
          </div>

          <div>
            <label className="block font-medium mb-1">Tracking Record</label>
            <select
              value={selectedTrackingId}
              onChange={(e) => {
                setSelectedTrackingId(e.target.value);
                const found = data.unverified.find(
                  (u) => String(u.tracking_id) === e.target.value
                );
                if (found) {
                  setDropLat(String(found.intended_lat));
                  setDropLng(String(found.intended_lng));
                }
              }}
              className="w-full h-9 border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 bg-white dark:bg-[#282A2E]"
            >
              {data.unverified.length === 0 ? (
                <option value="">All active tracked deliveries verified</option>
              ) : (
                data.unverified.map((u) => (
                  <option key={u.tracking_id} value={u.tracking_id}>
                    Tracking #{u.tracking_id} · Order #{u.order_id} ({u.customer_name})
                  </option>
                ))
              )}
            </select>
          </div>

          {activeCandidate && (
            <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] space-y-1">
              <div className="font-medium">
                {activeCandidate.intended_address} ({activeCandidate.pincode})
              </div>
              <div className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                Target GPS: {activeCandidate.intended_lat}, {activeCandidate.intended_lng}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => applyPreset('accurate')}
              className="flex-1 h-8 px-2.5 rounded-md border border-[#CFE2D7] dark:border-[#2E5442] bg-[#EEF5F1] dark:bg-[#1E3329] text-[#2E6B4E] dark:text-[#6EE7B7] font-medium"
            >
              Accurate Drop (15m)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('mismatch')}
              className="flex-1 h-8 px-2.5 rounded-md border border-[#EACACA] dark:border-[#592E2E] bg-[#FBEFEF] dark:bg-[#382020] text-[#A63A3A] dark:text-[#FCA5A5] font-medium"
            >
              Wrong Address (320m)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-medium text-[#737373] dark:text-[#9AA0A6] mb-1">
                OTP Code
              </label>
              <input
                type="text"
                maxLength={10}
                placeholder="Optional"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full h-8 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-2.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737373] dark:text-[#9AA0A6] mb-1">
                Drop Lat
              </label>
              <input
                type="text"
                required
                value={dropLat}
                onChange={(e) => setDropLat(e.target.value)}
                className="w-full h-8 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-2.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-[#737373] dark:text-[#9AA0A6] mb-1">
                Drop Lng
              </label>
              <input
                type="text"
                required
                value={dropLng}
                onChange={(e) => setDropLng(e.target.value)}
                className="w-full h-8 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-2.5 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#737373] dark:text-[#9AA0A6] mb-1">
              Proof Photo URL
            </label>
            <input
              type="text"
              required
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              className="w-full h-8 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-2.5 font-mono text-[11px]"
            />
          </div>

          <div
            className={`p-3 rounded-md border flex items-center justify-between ${
              previewMismatch
                ? 'bg-[#FBEFEF] dark:bg-[#382020] border-[#EACACA] dark:border-[#592E2E] text-[#A63A3A] dark:text-[#FCA5A5]'
                : 'bg-[#EEF5F1] dark:bg-[#1E3329] border-[#CFE2D7] dark:border-[#2E5442] text-[#2E6B4E] dark:text-[#6EE7B7]'
            }`}
          >
            <div>
              <div className="font-mono font-semibold">
                Haversine Distance: {previewDrift}m
              </div>
              <div className="text-[11px]">
                {!otpCode.trim()
                  ? 'Missing OTP triggers MISMATCH'
                  : previewDrift > 100
                  ? 'Exceeds 100m geo-fence radius'
                  : 'Within 100m radius with OTP'}
              </div>
            </div>
            <StatusPill status={previewMismatch ? 'MISMATCH' : 'MATCHED'} />
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedTrackingId}
            className="w-full h-9 rounded-md bg-[#D97745] hover:bg-[#C46636] disabled:bg-[#E8E7E2] dark:disabled:bg-[#32353B] disabled:text-[#8F8F8B] text-white font-semibold transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Verification'}
          </button>
        </form>

        {/* Recent Flagged Mismatches */}
        <div className="lg:col-span-7 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-[#A63A3A]" />
              <h3 className="text-[14px] font-semibold">Recent Mismatch Incidents</h3>
            </div>
            <span className="text-xs font-mono text-[#737373] dark:text-[#9AA0A6]">
              v_wrong_address_audit
            </span>
          </div>

          <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] flex-1">
            {data.mismatches.map((m) => (
              <div
                key={m.verification_id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#A63A3A] dark:text-[#FCA5A5]">
                      Order #{m.order_id}
                    </span>
                    <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                      {m.drift_meters}m drift · OTP: {m.otp_code || 'NULL'}
                    </span>
                  </div>
                  <div className="text-[#202124] dark:text-[#F1F1EE] truncate">
                    {m.intended_address} → <span className="text-[#A63A3A] dark:text-[#FCA5A5]">{m.drop_location}</span>
                  </div>
                  <div className="text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                    Rider: {m.partner_name}
                  </div>
                </div>

                <div>
                  {m.complaint_id ? (
                    <StatusPill status={m.complaint_status} />
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEscalate(m.verification_id)}
                      className="px-3 py-1.5 rounded-md bg-[#A63A3A] hover:bg-[#8E2F2F] text-white text-[11px] font-medium"
                    >
                      Escalate Ticket
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[14px] font-semibold">Verification Audit Log</h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order, customer, rider..."
                className="h-8 pl-8 pr-3 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] text-xs"
              />
            </div>

            {['ALL', 'MISMATCH', 'MATCHED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`h-8 px-3 rounded-md text-xs font-mono font-medium border ${
                  statusFilter === st
                    ? 'bg-[#202124] dark:bg-[#D97745] text-white border-[#202124] dark:border-[#D97745]'
                    : 'bg-white dark:bg-[#202124] text-[#737373] dark:text-[#9AA0A6] border-[#E8E7E2] dark:border-[#32353B]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
              <tr>
                <th className="py-2.5 px-4">Order</th>
                <th className="py-2.5 px-4">Customer & Intended Address</th>
                <th className="py-2.5 px-4">Drop Coordinates</th>
                <th className="py-2.5 px-4 text-right">Drift</th>
                <th className="py-2.5 px-4">OTP</th>
                <th className="py-2.5 px-4">Rider</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
              {data.items.map((row) => (
                <tr key={row.verification_id} className="hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]">
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold">#{row.order_id}</td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium">{row.customer_name}</div>
                    <div className="text-xs text-[#737373] dark:text-[#9AA0A6] truncate max-w-[240px]">
                      {row.intended_address}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#737373] dark:text-[#9AA0A6]">
                    <div>
                      {row.delivered_lat}, {row.delivered_lng}
                    </div>
                    <div className="text-[11px] text-[#8F8F8B] truncate max-w-[200px]">
                      {row.drop_location}
                    </div>
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums ${
                      row.drift_meters > 100
                        ? 'text-[#A63A3A] dark:text-[#FCA5A5]'
                        : 'text-[#2E6B4E] dark:text-[#6EE7B7]'
                    }`}
                  >
                    {row.drift_meters}m
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs">
                    {row.otp_code ? (
                      row.otp_code
                    ) : (
                      <span className="text-[#8F8F8B] italic">NULL</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#737373] dark:text-[#9AA0A6]">
                    {row.partner_name}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusPill status={row.address_match_status} />
                  </td>
                  <td className="py-2.5 px-4">
                    {row.address_match_status === 'MISMATCH' && !row.complaint_id ? (
                      <button
                        type="button"
                        onClick={() => handleEscalate(row.verification_id)}
                        className="px-2.5 py-1 rounded bg-[#A63A3A] text-white text-[11px] font-medium hover:bg-[#8E2F2F]"
                      >
                        Escalate
                      </button>
                    ) : row.complaint_id ? (
                      <StatusPill status={row.complaint_status} />
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#2E6B4E] dark:text-[#6EE7B7] text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Clean
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={data.page}
          limit={data.limit}
          total={data.total}
          totalPages={data.totalPages}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}
