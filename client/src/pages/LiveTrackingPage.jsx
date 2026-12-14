import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Navigation, Search, UserPlus } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';
import PaginationBar from '../components/PaginationBar';
import ChennaiMap from '../components/ChennaiMap';

const ORDER_STEPS = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export default function LiveTrackingPage() {
  const { showToast, refreshHealth } = useSqlSpy();
  const [searchParams] = useSearchParams();

  const [scope, setScope] = useState('active');
  const [mapData, setMapData] = useState({ counts: {}, markers: [] });

  const [ordersData, setOrdersData] = useState({
    items: [],
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedOrderId, setSelectedOrderId] = useState(
    searchParams.get('orderId') ? Number(searchParams.get('orderId')) : null
  );
  const [detail, setDetail] = useState(null);
  const [partnerToAssign, setPartnerToAssign] = useState('');
  const [pingForm, setPingForm] = useState({
    current_location: 'Anna Salai Junction, Chennai',
    latitude: '13.035500',
    longitude: '80.242800',
    tracking_status: 'IN_TRANSIT',
  });

  const loadMap = useCallback(async () => {
    const res = await apiFetch(`/api/tracking/map?scope=${scope}`);
    setMapData(res);
  }, [scope]);

  const loadOrders = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
      status: statusFilter,
    });
    const res = await apiFetch(`/api/tracking/orders?${qs.toString()}`);
    setOrdersData(res);
    if (!selectedOrderId && res.items.length > 0) {
      setSelectedOrderId(res.items[0].order_id);
    }
  }, [page, limit, search, statusFilter, selectedOrderId]);

  const loadDetail = useCallback(async (oid) => {
    if (!oid) return;
    const res = await apiFetch(`/api/tracking/orders/${oid}`);
    setDetail(res);
    if (res.partners?.length > 0) {
      setPartnerToAssign(String(res.partners[0].delivery_partner_id));
    }
    if (res.order?.customer_lat && res.order?.restaurant_lat) {
      const midLat = ((Number(res.order.restaurant_lat) + Number(res.order.customer_lat)) / 2).toFixed(6);
      const midLng = ((Number(res.order.restaurant_lng) + Number(res.order.customer_lng)) / 2).toFixed(6);
      setPingForm((prev) => ({
        ...prev,
        latitude: midLat,
        longitude: midLng,
      }));
    }
  }, []);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (selectedOrderId) {
      loadDetail(selectedOrderId);
    }
  }, [selectedOrderId, loadDetail]);

  const handleAdvance = async () => {
    if (!selectedOrderId) return;
    try {
      const res = await apiFetch(`/api/tracking/orders/${selectedOrderId}/advance`, {
        method: 'POST',
      });
      showToast(
        `Order #${selectedOrderId}: ${res.previousStatus} → ${res.nextStatus} (trigger logged history!)`,
        'success'
      );
      await Promise.all([loadOrders(), loadDetail(selectedOrderId), loadMap()]);
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignPartner = async (e) => {
    e.preventDefault();
    if (!selectedOrderId || !partnerToAssign) return;
    try {
      await apiFetch(`/api/tracking/orders/${selectedOrderId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ delivery_partner_id: Number(partnerToAssign) }),
      });
      showToast(`Rider assigned to Order #${selectedOrderId} (status → BUSY)`, 'success');
      await Promise.all([loadOrders(), loadDetail(selectedOrderId), loadMap()]);
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendPing = async (e) => {
    e.preventDefault();
    if (!selectedOrderId) return;
    try {
      await apiFetch(`/api/tracking/orders/${selectedOrderId}/ping`, {
        method: 'POST',
        body: JSON.stringify({
          current_location: pingForm.current_location,
          latitude: Number(pingForm.latitude),
          longitude: Number(pingForm.longitude),
          tracking_status: pingForm.tracking_status,
        }),
      });
      showToast(`GPS Ping recorded for Order #${selectedOrderId}`, 'success');
      await Promise.all([loadDetail(selectedOrderId), loadMap()]);
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const ord = detail?.order;
  const activeStepIndex = ord ? ORDER_STEPS.indexOf(ord.order_status) : -1;
  const isTerminal = ord && ['DELIVERED', 'CANCELLED'].includes(ord.order_status);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
          Live Fleet
        </h2>
        <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
          Scoped Chennai Leaflet tracking, 7-step fulfillment lifecycle, and GPS telemetry
        </p>
      </div>

      {/* Scoped Interactive Chennai Fleet Map */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-4 shadow-[0_1px_2px_rgba(32,33,36,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#202124] dark:text-[#F1F1EE]">
              Chennai Live Fleet & Geo-Fence Map
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#9AA0A6]">
              Scoped markers prevent clutter; route polyline renders for selected Order #
              {selectedOrderId || '—'}
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] p-0.5 gap-0.5 text-xs">
            {[
              { key: 'active', label: `Live Active (${mapData.counts?.active ?? 0})` },
              { key: 'mismatch', label: `Mismatch Hotspots (${mapData.counts?.mismatch ?? 0})` },
              { key: 'delivered', label: `Delivered (${mapData.counts?.delivered ?? 0})` },
              { key: 'all', label: `All (${mapData.counts?.all ?? 0})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setScope(tab.key)}
                className={`px-3 py-1 rounded font-mono font-semibold transition-colors ${
                  scope === tab.key
                    ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                    : 'text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[360px]">
          <ChennaiMap
            markers={mapData.markers || []}
            selectedOrderId={selectedOrderId}
            selectedOrderDetail={ord}
            selectedRoutePoints={detail?.trackingPoints || []}
            onSelectOrder={(oid) => setSelectedOrderId(oid)}
          />
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Pane */}
        <div className="lg:col-span-5 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] overflow-hidden flex flex-col">
          <div className="p-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] space-y-2.5 bg-[#FAFAF8] dark:bg-[#282A2E]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order #, customer, restaurant, rider..."
                className="w-full pl-8 pr-3 py-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs focus:outline-none focus:border-[#D97745]"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {['ALL', 'ACTIVE', 'DELIVERED', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border ${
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

          <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] max-h-[540px] overflow-y-auto flex-1">
            {ordersData.items.map((o) => {
              const selected = Number(o.order_id) === Number(selectedOrderId);
              return (
                <button
                  key={o.order_id}
                  type="button"
                  onClick={() => setSelectedOrderId(o.order_id)}
                  className={`w-full text-left p-3.5 transition-colors flex items-start justify-between gap-2 ${
                    selected
                      ? 'bg-[#FAF1EC] dark:bg-[#282A2E] border-l-2 border-l-[#D97745]'
                      : 'hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-xs">#{o.order_id}</span>
                      <span className="font-semibold text-xs truncate">{o.customer_name}</span>
                    </div>
                    <div className="text-[11px] text-[#737373] dark:text-[#9AA0A6] truncate mt-0.5">
                      {o.restaurant_name} → {o.delivery_address}
                    </div>
                    <div className="text-[10px] font-mono text-[#8F8F8B] mt-1">
                      {o.order_date} • ₹{Number(o.total_amount).toFixed(2)}
                    </div>
                  </div>
                  <StatusPill status={o.order_status} />
                </button>
              );
            })}
          </div>

          <PaginationBar
            page={ordersData.page}
            limit={ordersData.limit}
            total={ordersData.total}
            totalPages={ordersData.totalPages}
            onPageChange={setPage}
            onLimitChange={(l) => {
              setLimit(l);
              setPage(1);
            }}
          />
        </div>

        {/* Right Pane */}
        <div className="lg:col-span-7 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] p-5 space-y-5">
          {!ord ? (
            <div className="py-16 text-center text-xs text-[#8F8F8B]">
              Select an order on the left or map to inspect its lifecycle state machine.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E8E7E2] dark:border-[#32353B]">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold">Order #{ord.order_id}</h3>
                    <StatusPill status={ord.order_status} />
                    {detail?.verification?.address_match_status && (
                      <StatusPill status={detail.verification.address_match_status} />
                    )}
                  </div>
                  <p className="text-xs text-[#737373] dark:text-[#9AA0A6] mt-1">
                    <strong className="text-[#202124] dark:text-[#F1F1EE]">{ord.customer_name}</strong>{' '}
                    • {ord.delivery_address} ({ord.pincode})
                  </p>
                  <p className="text-[11px] font-mono text-[#8F8F8B] mt-0.5">
                    From: {ord.restaurant_name} | Rider: {ord.partner_name || 'Unassigned'}{' '}
                    {ord.vehicle_number ? `(${ord.vehicle_number})` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isTerminal}
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] disabled:bg-[#E8E7E2] dark:disabled:bg-[#32353B] disabled:text-[#8F8F8B] text-white text-xs font-semibold transition-colors"
                >
                  {isTerminal ? 'Terminal State' : 'Advance Status'}
                  {!isTerminal && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* 7-Step Lifecycle State-Machine Stepper */}
              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6] mb-3">
                  7-Step Lifecycle State Machine
                </h4>
                {ord.order_status === 'CANCELLED' ? (
                  <div className="p-3 rounded-md bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] text-xs font-semibold text-[#A63A3A] dark:text-[#FCA5A5]">
                    Order Cancelled — Payment status: {ord.payment_status}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const done = activeStepIndex > idx || ord.order_status === 'DELIVERED';
                      const current = activeStepIndex === idx && ord.order_status !== 'DELIVERED';
                      return (
                        <div
                          key={step}
                          className={`p-2 rounded-md border text-center ${
                            done
                              ? 'bg-[#EEF5F1] dark:bg-[#1E3329] border-[#CFE2D7] dark:border-[#2E5442] text-[#2E6B4E] dark:text-[#6EE7B7]'
                              : current
                              ? 'bg-[#FAF1EC] dark:bg-[#33241C] border-[#D97745] text-[#D97745]'
                              : 'bg-[#FAFAF8] dark:bg-[#282A2E] border-[#E8E7E2] dark:border-[#32353B] text-[#8F8F8B]'
                          }`}
                        >
                          <div className="w-5 h-5 mx-auto rounded-full flex items-center justify-center text-[10px] font-mono font-bold mb-1 border border-current">
                            {done ? <Check className="w-3 h-3" /> : idx + 1}
                          </div>
                          <div className="text-[9.5px] font-mono font-semibold leading-tight break-words">
                            {step.replace(/_/g, ' ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assign Rider & Simulate GPS Ping */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form
                  onSubmit={handleAssignPartner}
                  className="p-3.5 rounded-lg bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] space-y-2.5 text-xs"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-[#758579]" /> Assign Delivery Partner
                  </div>
                  <select
                    value={partnerToAssign}
                    onChange={(e) => setPartnerToAssign(e.target.value)}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2.5 py-1.5 bg-white dark:bg-[#202124]"
                  >
                    {(detail?.partners || []).map((p) => (
                      <option key={p.delivery_partner_id} value={p.delivery_partner_id}>
                        {p.partner_name} ({p.vehicle_number}) — {p.availability_status}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="w-full py-1.5 rounded-md bg-[#758579] hover:bg-[#647368] text-white font-semibold"
                  >
                    Assign & Set BUSY
                  </button>
                </form>

                <form
                  onSubmit={handleSendPing}
                  className="p-3.5 rounded-lg bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] space-y-2 text-xs"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-[#D97745]" /> Simulate GPS Ping
                  </div>
                  <input
                    type="text"
                    required
                    value={pingForm.current_location}
                    onChange={(e) =>
                      setPingForm({ ...pingForm, current_location: e.target.value })
                    }
                    placeholder="Current landmark"
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2.5 py-1 bg-white dark:bg-[#202124]"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      required
                      value={pingForm.latitude}
                      onChange={(e) => setPingForm({ ...pingForm, latitude: e.target.value })}
                      className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2 py-1 bg-white dark:bg-[#202124] font-mono text-[11px]"
                    />
                    <input
                      type="text"
                      required
                      value={pingForm.longitude}
                      onChange={(e) => setPingForm({ ...pingForm, longitude: e.target.value })}
                      className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2 py-1 bg-white dark:bg-[#202124] font-mono text-[11px]"
                    />
                    <select
                      value={pingForm.tracking_status}
                      onChange={(e) =>
                        setPingForm({ ...pingForm, tracking_status: e.target.value })
                      }
                      className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-1.5 py-1 bg-white dark:bg-[#202124] font-mono text-[11px]"
                    >
                      <option value="PICKED_UP">PICKED_UP</option>
                      <option value="IN_TRANSIT">IN_TRANSIT</option>
                      <option value="DELIVERED">DELIVERED</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-1.5 rounded-md bg-[#202124] dark:bg-[#D97745] hover:bg-[#2C2E33] text-white font-semibold"
                  >
                    Record GPS Coordinate
                  </button>
                </form>
              </div>

              {/* Timelines */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-semibold mb-2">
                    Status History ({detail?.history?.length || 0})
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {(detail?.history || []).map((h) => (
                      <div
                        key={h.history_id}
                        className="px-3 py-1.5 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] flex justify-between gap-2"
                      >
                        <span className="font-mono text-[11px] font-semibold">
                          {h.current_status}
                        </span>
                        <span className="font-mono text-[10px] text-[#737373] dark:text-[#9AA0A6]">
                          {h.updated_at}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">
                    GPS Breadcrumbs ({detail?.trackingPoints?.length || 0})
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {(detail?.trackingPoints || []).length === 0 ? (
                      <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] text-[#8F8F8B]">
                        No tracking pings yet.
                      </div>
                    ) : (
                      detail.trackingPoints.map((pt) => (
                        <div
                          key={pt.tracking_id}
                          className="px-3 py-1.5 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B]"
                        >
                          <div className="flex justify-between font-mono text-[10px] text-[#758579] font-semibold">
                            <span>{pt.tracking_status}</span>
                            <span>{pt.last_updated}</span>
                          </div>
                          <div className="text-[11px] truncate">{pt.current_location}</div>
                          <div className="font-mono text-[10px] text-[#8F8F8B]">
                            ({pt.latitude}, {pt.longitude})
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
