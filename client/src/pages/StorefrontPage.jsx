import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';

export default function StorefrontPage() {
  const { showToast, refreshHealth } = useSqlSpy();
  const navigate = useNavigate();

  const [activeOnly, setActiveOnly] = useState(true);
  const [vegOnly, setVegOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(500);
  const [selectedCuisine, setSelectedCuisine] = useState('');
  const [search, setSearch] = useState('');

  const [catalog, setCatalog] = useState({ restaurants: [], cuisines: [] });
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cartRest, setCartRest] = useState(null);
  const [cart, setCart] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [addressId, setAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [simulateFailed, setSimulateFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showAddAddr, setShowAddAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    street: '',
    city: 'Chennai',
    pincode: '600020',
    address_type: 'HOME',
  });

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        activeOnly: String(activeOnly),
        vegOnly: String(vegOnly),
        maxPrice: String(maxPrice),
        cuisine: selectedCuisine,
        search,
      });
      const res = await apiFetch(`/api/storefront/catalog?${qs.toString()}`);
      setCatalog(res);
    } finally {
      setLoading(false);
    }
  }, [activeOnly, vegOnly, maxPrice, selectedCuisine, search]);

  const loadCustomers = useCallback(async () => {
    const res = await apiFetch('/api/storefront/customers');
    setCustomers(res);
    if (res.length > 0 && !customerId) {
      setCustomerId(String(res[0].customer_id));
      if (res[0].addresses?.length > 0) {
        setAddressId(String(res[0].addresses[0].address_id));
      }
    }
  }, [customerId]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.customer_id) === String(customerId)),
    [customers, customerId]
  );

  useEffect(() => {
    if (selectedCustomer) {
      const addrs = selectedCustomer.addresses || [];
      if (!addrs.some((a) => String(a.address_id) === String(addressId))) {
        setAddressId(addrs[0] ? String(addrs[0].address_id) : '');
      }
    }
  }, [selectedCustomer, addressId]);

  const addToCart = (restaurant, item) => {
    if (!restaurant.is_active) {
      showToast('Restaurant is currently inactive.', 'error');
      return;
    }
    if (item.availability_status !== 'AVAILABLE') {
      showToast(`${item.item_name} is ${item.availability_status}`, 'error');
      return;
    }

    if (cartRest && cartRest.restaurant_id !== restaurant.restaurant_id && cart.length > 0) {
      setCartRest(restaurant);
      setCart([{ item_id: item.item_id, item_name: item.item_name, price: Number(item.price), quantity: 1 }]);
      showToast(`Cart switched to ${restaurant.restaurant_name}`, 'info');
      setDrawerOpen(true);
      return;
    }

    setCartRest(restaurant);
    setCart((prev) => {
      const existing = prev.find((c) => c.item_id === item.item_id);
      if (existing) {
        return prev.map((c) => (c.item_id === item.item_id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { item_id: item.item_id, item_name: item.item_name, price: Number(item.price), quantity: 1 }];
    });
  };

  const updateQty = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item_id === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const itemsSubtotal = cart.reduce((acc, c) => acc + c.price * c.quantity, 0);
  const deliveryFee = cart.length > 0 ? 35 : 0;
  const grandTotal = itemsSubtotal + deliveryFee;
  const totalCount = cart.reduce((acc, c) => acc + c.quantity, 0);

  const handleQuickAddAddress = async (e) => {
    e.preventDefault();
    if (!customerId || !newAddr.street.trim()) return;
    try {
      const created = await apiFetch('/api/storefront/addresses', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: Number(customerId),
          ...newAddr,
        }),
      });
      await loadCustomers();
      setAddressId(String(created.address_id));
      setShowAddAddr(false);
      setNewAddr({ street: '', city: 'Chennai', pincode: '600020', address_type: 'HOME' });
      showToast('Saved new address to ADDRESS table', 'success');
      refreshHealth();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCheckout = async () => {
    if (!customerId || !addressId || !cartRest || cart.length === 0) {
      showToast('Select customer, delivery address, and at least one dish.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/storefront/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: Number(customerId),
          restaurant_id: cartRest.restaurant_id,
          address_id: Number(addressId),
          payment_method: paymentMethod,
          delivery_fee: deliveryFee,
          simulate_failed_payment: simulateFailed,
          items: cart.map((c) => ({ item_id: c.item_id, quantity: c.quantity })),
        }),
      });
      showToast(
        simulateFailed
          ? `Order #${res.order.order_id} created as CANCELLED with FAILED payment`
          : `Atomic Order #${res.order.order_id} placed via BEGIN...COMMIT!`,
        simulateFailed ? 'error' : 'success'
      );
      setCart([]);
      setCartRest(null);
      setDrawerOpen(false);
      refreshHealth();
      navigate(`/tracking?orderId=${res.order.order_id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
          Storefront & Orders
        </h2>
        <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
          Filter active Chennai kitchens and execute atomic transactional order placement
        </p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-4 shadow-[0_1px_2px_rgba(32,33,36,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#8F8F8B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants, Chennai neighborhoods, or dishes..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] text-xs focus:outline-none focus:bg-white dark:focus:bg-[#202124] focus:border-[#D97745]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={activeOnly}
                onChange={(e) => setActiveOnly(e.target.checked)}
                className="accent-[#D97745] w-4 h-4"
              />
              Active Only
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="accent-[#758579] w-4 h-4"
              />
              Veg Only
            </label>

            <div className="flex items-center gap-2 bg-[#FAFAF8] dark:bg-[#282A2E] px-3 py-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B]">
              <span className="text-[#737373] dark:text-[#9AA0A6]">Max Price:</span>
              <input
                type="range"
                min={50}
                max={500}
                step={10}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-[#D97745] w-24"
              />
              <span className="font-mono font-semibold w-12 text-right">₹{maxPrice}</span>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white font-semibold transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              Cart ({totalCount}) • ₹{grandTotal.toFixed(0)}
            </button>
          </div>
        </div>

        {/* Cuisine Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCuisine('')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
              selectedCuisine === ''
                ? 'bg-[#202124] dark:bg-[#D97745] text-white border-[#202124] dark:border-[#D97745]'
                : 'bg-[#FAFAF8] dark:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6] border-[#E8E7E2] dark:border-[#32353B]'
            }`}
          >
            All Cuisines
          </button>
          {(catalog.cuisines || []).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCuisine(selectedCuisine === c ? '' : c)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                selectedCuisine === c
                  ? 'bg-[#D97745] text-white border-[#D97745]'
                  : 'bg-[#FAFAF8] dark:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6] border-[#E8E7E2] dark:border-[#32353B] hover:border-[#D97745]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Restaurant Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs font-mono text-[#8F8F8B]">
          Loading RESTAURANT & FOOD_ITEM catalog...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {catalog.restaurants.map((r) => (
            <div
              key={r.restaurant_id}
              className={`bg-white dark:bg-[#202124] border rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] overflow-hidden flex flex-col ${
                r.is_active
                  ? 'border-[#E8E7E2] dark:border-[#32353B]'
                  : 'border-[#EACACA] dark:border-[#592E2E] opacity-75'
              }`}
            >
              <div className="p-4 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#202124] dark:text-[#F1F1EE]">
                      {r.restaurant_name}
                    </h3>
                    {!r.is_active && <StatusPill status="INACTIVE" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#737373] dark:text-[#9AA0A6] mt-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#D97745]" /> {r.location}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-[#758579]" /> {r.opening_time?.slice(0, 5)}–
                      {r.closing_time?.slice(0, 5)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {r.cuisines.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] text-[10px] font-medium text-[#737373] dark:text-[#9AA0A6]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="px-2.5 py-1 rounded-md bg-[#FAF1EC] dark:bg-[#33241C] border border-[#EBD2C4] dark:border-[#543728] text-[#D97745] font-mono text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {r.rating ? Number(r.rating).toFixed(1) : 'NEW'}
                </div>
              </div>

              <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] flex-1">
                {r.items.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8F8F8B]">
                    No menu items match the active price/veg filters.
                  </div>
                ) : (
                  r.items.map((item) => {
                    const available = item.availability_status === 'AVAILABLE' && r.is_active;
                    const inCart =
                      cartRest?.restaurant_id === r.restaurant_id
                        ? cart.find((c) => c.item_id === item.item_id)
                        : null;

                    return (
                      <div
                        key={item.item_id}
                        className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-sm border shrink-0 ${
                                item.is_veg
                                  ? 'border-[#2E6B4E] bg-[#2E6B4E]'
                                  : 'border-[#A63A3A] bg-[#A63A3A]'
                              }`}
                              title={item.is_veg ? 'Veg' : 'Non-Veg'}
                            />
                            <span className="font-semibold text-xs text-[#202124] dark:text-[#F1F1EE] truncate">
                              {item.item_name}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F1F1ED] dark:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6]">
                              {item.category}
                            </span>
                            {item.availability_status !== 'AVAILABLE' && (
                              <StatusPill status={item.availability_status} />
                            )}
                          </div>
                          {item.description && (
                            <p className="text-[11px] text-[#737373] dark:text-[#9AA0A6] mt-0.5 line-clamp-1">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono font-semibold text-xs tabular-nums">
                            ₹{Number(item.price).toFixed(2)}
                          </span>
                          {inCart ? (
                            <div className="inline-flex items-center border border-[#D97745] rounded-md overflow-hidden bg-[#FAF1EC] dark:bg-[#33241C]">
                              <button
                                type="button"
                                onClick={() => updateQty(item.item_id, -1)}
                                className="px-2 py-1 text-[#D97745] hover:bg-[#D97745] hover:text-white"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 font-mono text-xs font-semibold">
                                {inCart.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(item.item_id, 1)}
                                className="px-2 py-1 text-[#D97745] hover:bg-[#D97745] hover:text-white"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!available}
                              onClick={() => addToCart(r, item)}
                              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#202124] dark:bg-[#282A2E] text-white hover:bg-[#D97745] disabled:bg-[#E8E7E2] dark:disabled:bg-[#282A2E] disabled:text-[#8F8F8B] disabled:cursor-not-allowed transition-colors"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-Over Cart & Atomic Checkout Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#202124]/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white dark:bg-[#202124] h-full shadow-2xl border-l border-[#E8E7E2] dark:border-[#32353B] flex flex-col">
            <div className="px-5 py-4 border-b border-[#E8E7E2] dark:border-[#32353B] flex items-center justify-between bg-[#FAFAF8] dark:bg-[#282A2E]">
              <div>
                <h3 className="text-sm font-semibold text-[#202124] dark:text-[#F1F1EE]">
                  Atomic Order Checkout
                </h3>
                <p className="text-[11px] font-mono text-[#737373] dark:text-[#9AA0A6]">
                  BEGIN → ORDERS + ORDER_ITEMS + PAYMENT → COMMIT
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-md hover:bg-[#F1F1ED] dark:hover:bg-[#32353B] text-[#737373]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">Select Customer</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 py-2 bg-white dark:bg-[#282A2E] focus:outline-none focus:border-[#D97745]"
                  >
                    {customers.map((c) => (
                      <option key={c.customer_id} value={c.customer_id}>
                        #{c.customer_id} — {c.first_name} {c.last_name} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold">Delivery Address</label>
                    <button
                      type="button"
                      onClick={() => setShowAddAddr(!showAddAddr)}
                      className="text-[11px] font-semibold text-[#D97745] hover:underline"
                    >
                      {showAddAddr ? 'Cancel' : '+ Quick-Add Address'}
                    </button>
                  </div>

                  {!showAddAddr ? (
                    <select
                      value={addressId}
                      onChange={(e) => setAddressId(e.target.value)}
                      className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 py-2 bg-white dark:bg-[#282A2E] focus:outline-none focus:border-[#D97745]"
                    >
                      {(selectedCustomer?.addresses || []).map((a) => (
                        <option key={a.address_id} value={a.address_id}>
                          [{a.address_type}] {a.street}, {a.city} - {a.pincode}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <form
                      onSubmit={handleQuickAddAddress}
                      className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] space-y-2"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Street & neighborhood"
                        value={newAddr.street}
                        onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                        className="w-full border border-[#E8E7E2] dark:border-[#32353B] rounded px-2.5 py-1.5 bg-white dark:bg-[#202124]"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={newAddr.city}
                          onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                          className="border border-[#E8E7E2] dark:border-[#32353B] rounded px-2 py-1.5 bg-white dark:bg-[#202124]"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Pincode"
                          value={newAddr.pincode}
                          onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                          className="border border-[#E8E7E2] dark:border-[#32353B] rounded px-2 py-1.5 bg-white dark:bg-[#202124] font-mono"
                        />
                        <select
                          value={newAddr.address_type}
                          onChange={(e) => setNewAddr({ ...newAddr, address_type: e.target.value })}
                          className="border border-[#E8E7E2] dark:border-[#32353B] rounded px-2 py-1.5 bg-white dark:bg-[#202124]"
                        >
                          <option value="HOME">HOME</option>
                          <option value="WORK">WORK</option>
                          <option value="OTHER">OTHER</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-md bg-[#758579] text-white font-semibold"
                      >
                        Save Address
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Cart Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">
                    Cart {cartRest ? `• ${cartRest.restaurant_name}` : ''}
                  </span>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCart([]);
                        setCartRest(null);
                      }}
                      className="text-[11px] text-[#A63A3A] inline-flex items-center gap-1 hover:underline"
                    >
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="p-6 text-center rounded-md border border-dashed border-[#E8E7E2] dark:border-[#32353B] text-[#8F8F8B]">
                    Your cart is empty. Add dishes from any active restaurant.
                  </div>
                ) : (
                  <div className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
                    {cart.map((c) => (
                      <div key={c.item_id} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{c.item_name}</div>
                          <div className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                            ₹{c.price.toFixed(2)} × {c.quantity}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQty(c.item_id, -1)}
                            className="p-1 rounded border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-semibold w-4 text-center">
                            {c.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(c.item_id, 1)}
                            className="p-1 rounded border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-semibold w-16 text-right">
                            ₹{(c.price * c.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-3 bg-[#FAFAF8] dark:bg-[#282A2E] p-3.5 rounded-lg border border-[#E8E7E2] dark:border-[#32353B]">
                <div className="font-semibold flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#758579]" /> Payment Method
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {['UPI', 'CARD', 'WALLET', 'COD'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-md font-mono font-semibold border text-[11px] ${
                        paymentMethod === m
                          ? 'bg-[#202124] dark:bg-[#D97745] text-white border-[#202124] dark:border-[#D97745]'
                          : 'bg-white dark:bg-[#202124] text-[#737373] dark:text-[#9AA0A6] border-[#E8E7E2] dark:border-[#32353B]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 pt-1 cursor-pointer text-[#A63A3A] dark:text-[#FCA5A5] font-semibold">
                  <input
                    type="checkbox"
                    checked={simulateFailed}
                    onChange={(e) => setSimulateFailed(e.target.checked)}
                    className="accent-[#A63A3A] w-4 h-4"
                  />
                  Simulate Failed Payment (Logs FAILED + CANCELLED)
                </label>
              </div>
            </div>

            <div className="p-5 border-t border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] space-y-3 text-xs">
              <div className="space-y-1 font-mono">
                <div className="flex justify-between text-[#737373] dark:text-[#9AA0A6]">
                  <span>Items Subtotal</span>
                  <span>₹{itemsSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#737373] dark:text-[#9AA0A6]">
                  <span>Delivery Fee</span>
                  <span>₹{deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold pt-1 border-t border-[#E8E7E2] dark:border-[#32353B]">
                  <span>Grand Total</span>
                  <span>₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={handleCheckout}
                className="w-full py-2.5 rounded-md bg-[#D97745] hover:bg-[#C46636] disabled:bg-[#E8E7E2] dark:disabled:bg-[#32353B] disabled:text-[#8F8F8B] text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Executing Transaction...' : 'Place Atomic Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
