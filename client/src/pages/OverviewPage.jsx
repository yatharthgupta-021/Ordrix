import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowUpRight, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';
import Modal from '../components/Modal';

const STATUS_COLORS = {
  DELIVERED: '#758579',
  OUT_FOR_DELIVERY: '#D97745',
  PICKED_UP: '#C46636',
  READY_FOR_PICKUP: '#94631F',
  PREPARING: '#B8B5AD',
  CONFIRMED: '#5F6368',
  PLACED: '#202124',
  CANCELLED: '#A63A3A',
};

const PAY_COLORS = ['#D97745', '#758579', '#202124', '#B8B5AD'];

export default function OverviewPage() {
  const { darkMode } = useSqlSpy();
  const [range, setRange] = useState('90D');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSecondary, setShowSecondary] = useState(false);
  const [inspectOrder, setInspectOrder] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const loadOverview = useCallback(async (selectedRange) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/dashboard/overview?range=${selectedRange}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview(range);
  }, [range, loadOverview]);

  const openOrderDetail = async (orderId) => {
    setInspectLoading(true);
    setInspectOrder({ order: { order_id: orderId }, items: [], history: [], complaints: [] });
    try {
      const detail = await apiFetch(`/api/dashboard/orders/${orderId}`);
      setInspectOrder(detail);
    } catch {
      setInspectOrder(null);
    } finally {
      setInspectLoading(false);
    }
  };

  const kpis = data?.kpis || {
    totalRevenue: 0,
    activeOrders: 0,
    avgDeliveryMins: 0,
    matchRate: 100,
    totalVerified: 0,
    unresolvedComplaints: 0,
  };

  const mismatches = data?.incidents?.mismatches || [];
  const openComplaints = data?.incidents?.complaints || [];
  const hasAlerts = mismatches.length > 0 || openComplaints.length > 0;

  const tooltipStyle = {
    backgroundColor: darkMode ? '#202124' : '#FFFFFF',
    borderColor: darkMode ? '#32353B' : '#E8E7E2',
    borderRadius: '6px',
    color: darkMode ? '#F1F1EE' : '#202124',
    fontSize: '12px',
    boxShadow: '0 2px 8px rgba(32, 33, 36, 0.08)',
  };

  const gridStroke = darkMode ? '#32353B' : '#E8E7E2';

  return (
    <div className="space-y-6">
      {/* A. Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
            Command Center
          </h2>
          <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
            Live order flow, settlement volume, and delivery verification across Chennai
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] p-0.5">
            {['7D', '30D', '90D', 'ALL'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors ${
                  range === r
                    ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                    : 'text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
                }`}
              >
                {r === 'ALL' ? 'All' : r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadOverview(range)}
            disabled={loading}
            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] text-xs font-medium text-[#202124] dark:text-[#F1F1EE] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#D97745]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* B. Unified KPI Strip */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E8E7E2] dark:divide-[#32353B]">
        <div className="p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
            Confirmed Revenue
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#202124] dark:text-[#F1F1EE]">
            ₹{Number(kpis.totalRevenue).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-[#8F8F8B]">{range} settled payments</div>
        </div>

        <div className="p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
            Active Live Orders
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#202124] dark:text-[#F1F1EE]">
            {kpis.activeOrders}
          </div>
          <div className="mt-1 text-[11px] text-[#758579]">In-flight fulfillment</div>
        </div>

        <div className="p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
            Average Delivery Time
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#202124] dark:text-[#F1F1EE]">
            {kpis.avgDeliveryMins}
            <span className="text-sm font-normal text-[#737373] dark:text-[#9AA0A6] ml-1">min</span>
          </div>
          <div className="mt-1 text-[11px] text-[#8F8F8B]">Placed to delivered</div>
        </div>

        <div className="p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
            Geo-Fence Match Rate
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#2E6B4E] dark:text-[#6EE7B7]">
            {kpis.matchRate}%
          </div>
          <div className="mt-1 text-[11px] text-[#8F8F8B]">{kpis.totalVerified} verified drops</div>
        </div>

        <div className="p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
            Open Incidents
          </div>
          <div
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              kpis.unresolvedComplaints > 0
                ? 'text-[#A63A3A] dark:text-[#FCA5A5]'
                : 'text-[#202124] dark:text-[#F1F1EE]'
            }`}
          >
            {kpis.unresolvedComplaints}
          </div>
          <div className="mt-1 text-[11px] text-[#8F8F8B]">Unresolved complaints</div>
        </div>
      </div>

      {/* C. Conditional Operational Alerts */}
      {hasAlerts && (
        <div className="bg-[#FBEFEF] dark:bg-[#2E1E1E] border border-[#EACACA] dark:border-[#592E2E] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#A63A3A] dark:text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Operational Attention Required
            </span>
            {mismatches[0] && (
              <span className="text-[#202124] dark:text-[#F1F1EE]">
                Latest geo-fence mismatch: <strong className="font-mono">Order #{mismatches[0].order_id}</strong> ({mismatches[0].drop_location})
              </span>
            )}
            {openComplaints[0] && (
              <span className="text-[#737373] dark:text-[#9AA0A6]">
                · {openComplaints.length} active ticket{openComplaints.length > 1 ? 's' : ''} ({openComplaints[0].issue_type})
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 font-medium">
            <Link
              to="/verification"
              className="inline-flex items-center gap-1 text-[#A63A3A] dark:text-[#FCA5A5] hover:underline"
            >
              Review Mismatches <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/support"
              className="inline-flex items-center gap-1 text-[#202124] dark:text-[#F1F1EE] hover:underline"
            >
              Open Queue <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* D. Primary Analytics (Balanced 2-Column Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[14px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
                Revenue & Order Volume
              </h3>
              <p className="text-xs text-[#737373] dark:text-[#9AA0A6]">
                Settled revenue (₹) and order count over {range}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#737373] dark:text-[#9AA0A6]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D97745]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#758579]" /> Orders
              </span>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.charts?.revenueSeries || []}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#737373' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#737373' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#758579' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (₹)"
                  stroke="#D97745"
                  strokeWidth={2}
                  fill="#D97745"
                  fillOpacity={0.1}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="orders"
                  name="Orders"
                  stroke="#758579"
                  strokeWidth={1.75}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5">
          <div className="mb-4">
            <h3 className="text-[14px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
              Order Status Distribution
            </h3>
            <p className="text-xs text-[#737373] dark:text-[#9AA0A6]">
              Lifecycle state breakdown ({range})
            </p>
          </div>

          <div className="h-64 flex items-center gap-4">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.charts?.statusDist || []}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {(data?.charts?.statusDist || []).map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] || '#8F8F8B'}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 divide-y divide-[#E8E7E2] dark:divide-[#32353B] max-h-60 overflow-y-auto">
              {(data?.charts?.statusDist || []).map((s) => (
                <div key={s.status} className="py-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: STATUS_COLORS[s.status] || '#8F8F8B' }}
                    />
                    <span className="truncate font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                      {s.status}
                    </span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* E. Live Orders Table */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
              Live Orders
            </h3>
            <p className="text-xs text-[#737373] dark:text-[#9AA0A6]">
              Select any order row to inspect line items, settlement, and status history
            </p>
          </div>
          <Link to="/tracking" className="text-xs font-medium text-[#D97745] hover:underline">
            View Live Fleet →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[#737373] dark:text-[#9AA0A6] font-medium uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-4">Order</th>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Restaurant</th>
                <th className="py-2.5 px-4">Payment</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
              {(data?.recentOrders || []).map((o) => (
                <tr
                  key={o.order_id}
                  onClick={() => openOrderDetail(o.order_id)}
                  className="hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold">#{o.order_id}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#737373] dark:text-[#9AA0A6] tabular-nums">
                    {o.order_date}
                  </td>
                  <td className="py-2.5 px-4 font-medium">{o.customer_name}</td>
                  <td className="py-2.5 px-4 text-[#737373] dark:text-[#9AA0A6]">
                    {o.restaurant_name}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6] mr-2">
                      {o.payment_method}
                    </span>
                    <StatusPill status={o.payment_status} />
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                    ₹{Number(o.total_amount).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusPill status={o.order_status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Secondary Analytics (Collapsible below primary operational view) */}
      <div className="border border-[#E8E7E2] dark:border-[#32353B] rounded-lg bg-white dark:bg-[#202124] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSecondary(!showSecondary)}
          className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] transition-colors"
        >
          <div>
            <span className="text-[13px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
              Secondary Analytics — Payment Methods & Top Restaurants
            </span>
            <span className="ml-2 text-xs text-[#737373] dark:text-[#9AA0A6]">
              ({range} breakdown)
            </span>
          </div>
          {showSecondary ? (
            <ChevronUp className="w-4 h-4 text-[#737373]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#737373]" />
          )}
        </button>

        {showSecondary && (
          <div className="p-5 pt-2 border-t border-[#E8E7E2] dark:border-[#32353B] grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6] mb-3">
                Payment Method Revenue ({range})
              </h4>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.charts?.paymentBreakdown || []}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="method" tick={{ fontSize: 11, fill: '#737373' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#737373' }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="revenue" name="Confirmed Revenue (₹)" radius={[4, 4, 0, 0]}>
                      {(data?.charts?.paymentBreakdown || []).map((_, idx) => (
                        <Cell key={idx} fill={PAY_COLORS[idx % PAY_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6] mb-3">
                Top Restaurants by Confirmed Revenue ({range})
              </h4>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data?.charts?.topRestaurants || []}
                    layout="vertical"
                    margin={{ left: 20, right: 16 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#737373' }} />
                    <YAxis
                      type="category"
                      dataKey="restaurant_name"
                      width={135}
                      tick={{ fontSize: 11, fill: '#737373' }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="revenue" name="Revenue (₹)" fill="#758579" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Order Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectOrder)}
        onClose={() => setInspectOrder(null)}
        title={`Order #${inspectOrder?.order?.order_id || ''}`}
        subtitle={
          inspectOrder?.order?.customer_name
            ? `${inspectOrder.order.customer_name} · ${inspectOrder.order.restaurant_name}`
            : 'Loading order details...'
        }
        maxWidth="max-w-2xl"
      >
        {inspectLoading ? (
          <div className="py-8 text-center text-xs font-mono text-[#8F8F8B]">
            Loading order records...
          </div>
        ) : inspectOrder?.order ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAFAF8] dark:bg-[#282A2E] p-3 rounded-md border border-[#E8E7E2] dark:border-[#32353B]">
              <div>
                <div className="text-[10px] uppercase text-[#8F8F8B]">Status</div>
                <div className="mt-1">
                  <StatusPill status={inspectOrder.order.order_status} />
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#8F8F8B]">Total</div>
                <div className="mt-1 font-mono font-semibold text-sm">
                  ₹{Number(inspectOrder.order.total_amount || 0).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#8F8F8B]">Payment</div>
                <div className="mt-1 font-mono">
                  {inspectOrder.order.payment_method} ({inspectOrder.order.payment_status})
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#8F8F8B]">Rider</div>
                <div className="mt-1 font-medium">
                  {inspectOrder.order.partner_name || 'Unassigned'}
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Line Items (ORDER_ITEMS)</h4>
              <div className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] text-[10px] uppercase text-[#737373] dark:text-[#9AA0A6]">
                    <tr>
                      <th className="py-2 px-3">Dish</th>
                      <th className="py-2 px-3 text-right">Qty</th>
                      <th className="py-2 px-3 text-right">Unit</th>
                      <th className="py-2 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
                    {inspectOrder.items.map((it) => (
                      <tr key={it.order_item_id}>
                        <td className="py-2 px-3 font-medium">{it.item_name}</td>
                        <td className="py-2 px-3 text-right font-mono">{it.quantity}</td>
                        <td className="py-2 px-3 text-right font-mono">
                          ₹{Number(it.unit_price).toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold">
                          ₹{Number(it.subtotal).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Lifecycle Timeline (ORDER_STATUS_HISTORY)</h4>
              <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] border border-[#E8E7E2] dark:border-[#32353B] rounded-md">
                {inspectOrder.history.map((h) => (
                  <div
                    key={h.history_id}
                    className="flex items-center justify-between px-3 py-2 bg-[#FAFAF8] dark:bg-[#282A2E]"
                  >
                    <span className="font-mono text-[11px]">
                      {h.previous_status ? `${h.previous_status} → ` : ''}
                      <strong>{h.current_status}</strong>
                    </span>
                    <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                      {h.updated_at}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
