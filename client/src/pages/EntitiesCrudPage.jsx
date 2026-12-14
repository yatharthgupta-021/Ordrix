import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import StatusPill from '../components/StatusPill';
import PaginationBar from '../components/PaginationBar';
import Modal from '../components/Modal';

const TABS = [
  { key: 'customers', label: 'Customers (+Phones)' },
  { key: 'addresses', label: 'Addresses' },
  { key: 'restaurants', label: 'Restaurants (+Cuisines)' },
  { key: 'food-items', label: 'Menu Items' },
  { key: 'partners', label: 'Delivery Partners' },
];

export default function EntitiesCrudPage() {
  const { showToast, refreshHealth } = useSqlSpy();
  const [searchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [tab, setTab] = useState(
    TABS.some((t) => t.key === initialTab) ? initialTab : 'customers'
  );
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 15, totalPages: 1 });
  const [lookups, setLookups] = useState({ customers: [], restaurants: [] });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const [chipInput, setChipInput] = useState({});

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && TABS.some((t) => t.key === paramTab)) {
      setTab(paramTab);
      setPage(1);
    }
  }, [searchParams]);

  const loadData = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit), search });
    const res = await apiFetch(`/api/entities/${tab}?${qs.toString()}`);
    setData(res);
  }, [tab, page, limit, search]);

  const loadLookups = useCallback(async () => {
    const res = await apiFetch('/api/entities/lookups');
    setLookups(res);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    if (tab === 'customers') {
      setForm({ first_name: '', last_name: '', dob: '1999-05-15', email: '', phonesText: '' });
    } else if (tab === 'addresses') {
      setForm({
        customer_id: lookups.customers[0]?.customer_id || 1,
        street: '',
        city: 'Chennai',
        pincode: '600020',
        address_type: 'HOME',
      });
    } else if (tab === 'restaurants') {
      setForm({
        restaurant_name: '',
        location: 'Adyar, Chennai',
        contact_number: '',
        opening_time: '09:00:00',
        closing_time: '22:30:00',
        rating: '',
        is_active: true,
        cuisinesText: 'South Indian',
      });
    } else if (tab === 'food-items') {
      setForm({
        restaurant_id: lookups.restaurants[0]?.restaurant_id || 1,
        item_name: '',
        description: '',
        price: '140.00',
        category: 'MAIN_COURSE',
        is_veg: true,
        availability_status: 'AVAILABLE',
      });
    } else {
      setForm({
        partner_name: '',
        phone_number: '',
        vehicle_number: '',
        availability_status: 'AVAILABLE',
      });
    }
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFormError(null);
    setForm({ ...row });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      const payload = { ...form };
      if (tab === 'customers' && !editing) {
        payload.phones = String(form.phonesText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (tab === 'restaurants' && !editing) {
        payload.cuisines = String(form.cuisinesText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }

      const idField =
        tab === 'customers'
          ? 'customer_id'
          : tab === 'addresses'
          ? 'address_id'
          : tab === 'restaurants'
          ? 'restaurant_id'
          : tab === 'food-items'
          ? 'item_id'
          : 'delivery_partner_id';

      if (editing) {
        await apiFetch(`/api/entities/${tab}/${editing[idField]}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Record updated in MySQL', 'success');
      } else {
        await apiFetch(`/api/entities/${tab}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Record inserted into MySQL', 'success');
      }
      setModalOpen(false);
      await Promise.all([loadData(), loadLookups()]);
      refreshHealth();
    } catch (err) {
      setFormError(err.apiError || { message: err.message });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await apiFetch(`/api/entities/${tab}/${deleteTarget.id}`, { method: 'DELETE' });
      showToast(`Deleted #${deleteTarget.id}`, 'success');
      setDeleteTarget(null);
      await Promise.all([loadData(), loadLookups()]);
      refreshHealth();
    } catch (err) {
      setDeleteError(err.apiError || { message: err.message });
    }
  };

  const addPhone = async (cid) => {
    const val = (chipInput[`p-${cid}`] || '').trim();
    if (!val) return;
    try {
      await apiFetch(`/api/entities/customers/${cid}/phones`, {
        method: 'POST',
        body: JSON.stringify({ phone_number: val }),
      });
      setChipInput((prev) => ({ ...prev, [`p-${cid}`]: '' }));
      await loadData();
      refreshHealth();
      showToast(`Added phone ${val}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const removePhone = async (cid, phone) => {
    try {
      await apiFetch(`/api/entities/customers/${cid}/phones/${encodeURIComponent(phone)}`, {
        method: 'DELETE',
      });
      await loadData();
      refreshHealth();
      showToast(`Removed phone ${phone}`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addCuisine = async (rid) => {
    const val = (chipInput[`c-${rid}`] || '').trim();
    if (!val) return;
    try {
      await apiFetch(`/api/entities/restaurants/${rid}/cuisines`, {
        method: 'POST',
        body: JSON.stringify({ cuisine_type: val }),
      });
      setChipInput((prev) => ({ ...prev, [`c-${rid}`]: '' }));
      await loadData();
      refreshHealth();
      showToast(`Added cuisine ${val}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const removeCuisine = async (rid, cuisine) => {
    try {
      await apiFetch(`/api/entities/restaurants/${rid}/cuisines/${encodeURIComponent(cuisine)}`, {
        method: 'DELETE',
      });
      await loadData();
      refreshHealth();
      showToast(`Removed cuisine ${cuisine}`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const quickUpdateField = async (entityType, id, row, patch) => {
    try {
      await apiFetch(`/api/entities/${entityType}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...row, ...patch }),
      });
      await loadData();
      showToast('Updated status', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
          Data Explorer
        </h2>
        <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
          Full relational CRUD across Customers, Addresses, Restaurants, Menu Items, and Delivery Partners
        </p>
      </div>

      {/* Sub-Tabs & Controls */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setPage(1);
                setSearch('');
              }}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                tab === t.key
                  ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                  : 'bg-[#FAFAF8] dark:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search table..."
              className="pl-8 pr-3 py-1.5 w-52 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] text-xs focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Record
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-[0_1px_2px_rgba(32,33,36,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6]">
              {tab === 'customers' && (
                <tr>
                  <th className="py-3 px-4">ID <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#F1F4F2] text-[#758579] ml-1">PK</span></th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">DOB / Age</th>
                  <th className="py-3 px-4">Email <span className="font-mono text-[9.5px] text-[#8F8F8B]">UNIQUE</span></th>
                  <th className="py-3 px-4">Phones (CUSTOMER_PHONE)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              )}
              {tab === 'addresses' && (
                <tr>
                  <th className="py-3 px-4">ID <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#F1F4F2] text-[#758579] ml-1">PK</span></th>
                  <th className="py-3 px-4">Customer <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#FBF5E8] text-[#94631F] ml-1">FK</span></th>
                  <th className="py-3 px-4">Street</th>
                  <th className="py-3 px-4">City / Pincode</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              )}
              {tab === 'restaurants' && (
                <tr>
                  <th className="py-3 px-4">ID <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#F1F4F2] text-[#758579] ml-1">PK</span></th>
                  <th className="py-3 px-4">Restaurant</th>
                  <th className="py-3 px-4">Hours / Rating</th>
                  <th className="py-3 px-4">Cuisines (RESTAURANT_CUISINE)</th>
                  <th className="py-3 px-4">Active</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              )}
              {tab === 'food-items' && (
                <tr>
                  <th className="py-3 px-4">ID <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#F1F4F2] text-[#758579] ml-1">PK</span></th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Restaurant <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#FBF5E8] text-[#94631F] ml-1">FK</span></th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4">Category / Veg</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              )}
              {tab === 'partners' && (
                <tr>
                  <th className="py-3 px-4">ID <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[#F1F4F2] text-[#758579] ml-1">PK</span></th>
                  <th className="py-3 px-4">Partner Name</th>
                  <th className="py-3 px-4">Phone <span className="font-mono text-[9.5px] text-[#8F8F8B]">UNIQUE</span></th>
                  <th className="py-3 px-4">Vehicle <span className="font-mono text-[9.5px] text-[#8F8F8B]">UNIQUE</span></th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              )}
            </thead>

            <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
              {tab === 'customers' &&
                data.items.map((c) => (
                  <tr key={c.customer_id} className="hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]">
                    <td className="py-3 px-4 font-mono font-semibold">#{c.customer_id}</td>
                    <td className="py-3 px-4 font-semibold">
                      {c.first_name} {c.last_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {c.dob} <span className="text-[#8F8F8B]">({c.age}y)</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">{c.email}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        {(c.phones || []).map((ph) => (
                          <span
                            key={ph}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F4F2] dark:bg-[#222B25] text-[#758579] dark:text-[#A3B5A8] border border-[#D3DDD6] dark:border-[#344238] font-mono text-[10px]"
                          >
                            {ph}
                            <button
                              type="button"
                              onClick={() => removePhone(c.customer_id, ph)}
                              className="hover:text-[#A63A3A]"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            placeholder="+Phone"
                            value={chipInput[`p-${c.customer_id}`] || ''}
                            onChange={(e) =>
                              setChipInput((prev) => ({
                                ...prev,
                                [`p-${c.customer_id}`]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addPhone(c.customer_id);
                              }
                            }}
                            className="w-24 px-1.5 py-0.5 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded text-[10px] font-mono focus:outline-none focus:border-[#D97745]"
                          />
                          <button
                            type="button"
                            onClick={() => addPhone(c.customer_id)}
                            className="px-1.5 py-0.5 rounded bg-[#202124] dark:bg-[#D97745] text-white text-[10px]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget({
                            id: c.customer_id,
                            label: `${c.first_name} ${c.last_name}`,
                          });
                        }}
                        className="p-1.5 rounded-md border border-[#EACACA] text-[#A63A3A] hover:bg-[#FBEFEF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

              {tab === 'addresses' &&
                data.items.map((a) => (
                  <tr key={a.address_id} className="hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]">
                    <td className="py-3 px-4 font-mono font-semibold">#{a.address_id}</td>
                    <td className="py-3 px-4 font-semibold">{a.customer_name}</td>
                    <td className="py-3 px-4">{a.street}</td>
                    <td className="py-3 px-4 font-mono">
                      {a.city} — {a.pincode}
                    </td>
                    <td className="py-3 px-4">
                      <StatusPill status={a.address_type} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="p-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget({ id: a.address_id, label: a.street });
                        }}
                        className="p-1.5 rounded-md border border-[#EACACA] text-[#A63A3A] hover:bg-[#FBEFEF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

              {tab === 'restaurants' &&
                data.items.map((r) => (
                  <tr key={r.restaurant_id} className="hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]">
                    <td className="py-3 px-4 font-mono font-semibold">#{r.restaurant_id}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{r.restaurant_name}</div>
                      <div className="text-[11px] text-[#737373] dark:text-[#9AA0A6]">{r.location}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div>
                        {r.opening_time?.slice(0, 5)}–{r.closing_time?.slice(0, 5)}
                      </div>
                      <div className="text-[#D97745] font-semibold">
                        ★ {r.rating ? Number(r.rating).toFixed(1) : 'NULL'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        {(r.cuisines || []).map((cu) => (
                          <span
                            key={cu}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF1EC] dark:bg-[#33241C] text-[#D97745] border border-[#EBD2C4] dark:border-[#543728] text-[10px] font-semibold"
                          >
                            {cu}
                            <button
                              type="button"
                              onClick={() => removeCuisine(r.restaurant_id, cu)}
                              className="hover:text-[#A63A3A]"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            placeholder="+Cuisine"
                            value={chipInput[`c-${r.restaurant_id}`] || ''}
                            onChange={(e) =>
                              setChipInput((prev) => ({
                                ...prev,
                                [`c-${r.restaurant_id}`]: e.target.value,
                              }))
                            }
                            className="w-20 px-1.5 py-0.5 border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded text-[10px] focus:outline-none focus:border-[#D97745]"
                          />
                          <button
                            type="button"
                            onClick={() => addCuisine(r.restaurant_id)}
                            className="px-1.5 py-0.5 rounded bg-[#202124] dark:bg-[#D97745] text-white text-[10px]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          quickUpdateField('restaurants', r.restaurant_id, r, {
                            is_active: !r.is_active,
                          })
                        }
                        className="cursor-pointer"
                      >
                        <StatusPill status={r.is_active ? 'ACTIVE' : 'INACTIVE'} />
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="p-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget({ id: r.restaurant_id, label: r.restaurant_name });
                        }}
                        className="p-1.5 rounded-md border border-[#EACACA] text-[#A63A3A] hover:bg-[#FBEFEF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

              {tab === 'food-items' &&
                data.items.map((it) => (
                  <tr key={it.item_id} className="hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]">
                    <td className="py-3 px-4 font-mono font-semibold">#{it.item_id}</td>
                    <td className="py-3 px-4 font-semibold">{it.item_name}</td>
                    <td className="py-3 px-4 text-[#737373] dark:text-[#9AA0A6]">{it.restaurant_name}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">
                      ₹{Number(it.price).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {it.category} • {it.is_veg ? 'VEG' : 'NON-VEG'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={it.availability_status}
                        onChange={(e) =>
                          quickUpdateField('food-items', it.item_id, it, {
                            availability_status: e.target.value,
                          })
                        }
                        className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2 py-1 bg-white dark:bg-[#282A2E] font-mono text-[11px]"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                        <option value="UNAVAILABLE">UNAVAILABLE</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(it)}
                        className="p-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget({ id: it.item_id, label: it.item_name });
                        }}
                        className="p-1.5 rounded-md border border-[#EACACA] text-[#A63A3A] hover:bg-[#FBEFEF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

              {tab === 'partners' &&
                data.items.map((p) => (
                  <tr key={p.delivery_partner_id} className="hover:bg-[#F8F8F5] dark:hover:bg-[#282A2E]">
                    <td className="py-3 px-4 font-mono font-semibold">#{p.delivery_partner_id}</td>
                    <td className="py-3 px-4 font-semibold">{p.partner_name}</td>
                    <td className="py-3 px-4 font-mono">{p.phone_number}</td>
                    <td className="py-3 px-4 font-mono">{p.vehicle_number}</td>
                    <td className="py-3 px-4">
                      <select
                        value={p.availability_status}
                        onChange={(e) =>
                          quickUpdateField('partners', p.delivery_partner_id, p, {
                            availability_status: e.target.value,
                          })
                        }
                        className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2 py-1 bg-white dark:bg-[#282A2E] font-mono text-[11px]"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="BUSY">BUSY</option>
                        <option value="OFFLINE">OFFLINE</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-md border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget({ id: p.delivery_partner_id, label: p.partner_name });
                        }}
                        className="p-1.5 rounded-md border border-[#EACACA] text-[#A63A3A] hover:bg-[#FBEFEF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${editing ? 'Edit' : 'Create'} ${tab.replace('-', ' ')}`}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          {formError && (
            <div className="p-3 rounded-md bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] text-[#A63A3A] dark:text-[#FCA5A5]">
              <strong>
                {formError.code} {formError.errno ? `(errno ${formError.errno})` : ''}:
              </strong>{' '}
              {formError.message}
              {formError.detail && <div className="font-mono text-[10px] mt-1">{formError.detail}</div>}
            </div>
          )}

          {tab === 'customers' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">First Name</label>
                  <input
                    required
                    value={form.first_name || ''}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 focus:outline-none focus:border-[#D97745]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Last Name</label>
                  <input
                    required
                    value={form.last_name || ''}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">DOB (Age computed in MySQL)</label>
                  <input
                    type="date"
                    required
                    value={form.dob || ''}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono focus:outline-none focus:border-[#D97745]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Email (UNIQUE)</label>
                  <input
                    type="email"
                    required
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>
              {!editing && (
                <div>
                  <label className="block font-semibold mb-1">
                    Phones (comma-separated, CUSTOMER_PHONE)
                  </label>
                  <input
                    value={form.phonesText || ''}
                    onChange={(e) => setForm({ ...form, phonesText: e.target.value })}
                    placeholder="9840011223, 9840011224"
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              )}
            </>
          )}

          {tab === 'addresses' && (
            <>
              <div>
                <label className="block font-semibold mb-1">Customer</label>
                <select
                  value={form.customer_id || ''}
                  onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                  className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                >
                  {lookups.customers.map((c) => (
                    <option key={c.customer_id} value={c.customer_id}>
                      #{c.customer_id} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Street</label>
                <input
                  required
                  value={form.street || ''}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">City</label>
                  <input
                    required
                    value={form.city || ''}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Pincode</label>
                  <input
                    required
                    value={form.pincode || ''}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Type</label>
                  <select
                    value={form.address_type || 'HOME'}
                    onChange={(e) => setForm({ ...form, address_type: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  >
                    <option value="HOME">HOME</option>
                    <option value="WORK">WORK</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {tab === 'restaurants' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Restaurant Name</label>
                  <input
                    required
                    value={form.restaurant_name || ''}
                    onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Location</label>
                  <input
                    required
                    value={form.location || ''}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Contact (UNIQUE)</label>
                  <input
                    required
                    value={form.contact_number || ''}
                    onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Opening</label>
                  <input
                    required
                    value={form.opening_time || ''}
                    onChange={(e) => setForm({ ...form, opening_time: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Closing</label>
                  <input
                    required
                    value={form.closing_time || ''}
                    onChange={(e) => setForm({ ...form, closing_time: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Rating (CHECK 1.0–5.0)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.rating ?? ''}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                    placeholder="Blank = NULL"
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 pt-5 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_active)}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="accent-[#D97745]"
                  />
                  Restaurant Active
                </label>
              </div>
              {!editing && (
                <div>
                  <label className="block font-semibold mb-1">Cuisines (comma-separated)</label>
                  <input
                    value={form.cuisinesText || ''}
                    onChange={(e) => setForm({ ...form, cuisinesText: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  />
                </div>
              )}
            </>
          )}

          {tab === 'food-items' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Restaurant</label>
                  <select
                    value={form.restaurant_id || ''}
                    onChange={(e) => setForm({ ...form, restaurant_id: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  >
                    {lookups.restaurants.map((r) => (
                      <option key={r.restaurant_id} value={r.restaurant_id}>
                        #{r.restaurant_id} — {r.restaurant_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Item Name</label>
                  <input
                    required
                    value={form.item_name || ''}
                    onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <input
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Price (CHECK &gt; 0)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.price ?? ''}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <input
                    required
                    value={form.category || ''}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Availability</label>
                  <select
                    value={form.availability_status || 'AVAILABLE'}
                    onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                    <option value="UNAVAILABLE">UNAVAILABLE</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_veg)}
                  onChange={(e) => setForm({ ...form, is_veg: e.target.checked })}
                  className="accent-[#758579]"
                />
                Vegetarian Item
              </label>
            </>
          )}

          {tab === 'partners' && (
            <>
              <div>
                <label className="block font-semibold mb-1">Partner Name</label>
                <input
                  required
                  value={form.partner_name || ''}
                  onChange={(e) => setForm({ ...form, partner_name: e.target.value })}
                  className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Phone (UNIQUE)</label>
                  <input
                    required
                    value={form.phone_number || ''}
                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Vehicle (UNIQUE)</label>
                  <input
                    required
                    value={form.vehicle_number || ''}
                    onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Availability</label>
                  <select
                    value={form.availability_status || 'AVAILABLE'}
                    onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
                    className="w-full border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] rounded-md px-3 py-1.5"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="BUSY">BUSY</option>
                    <option value="OFFLINE">OFFLINE</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[#E8E7E2] dark:border-[#32353B] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white font-semibold"
            >
              {editing ? 'Update Record' : 'Insert Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* FK-Safe Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Relational Delete"
        subtitle="MySQL FOREIGN KEY constraints (ON DELETE RESTRICT) protect referenced records."
      >
        <div className="space-y-4 text-xs">
          <p>
            Are you sure you want to delete <strong>#{deleteTarget?.id}</strong> ({deleteTarget?.label}
            )?
          </p>

          {deleteError && (
            <div className="p-3 rounded-md bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] text-[#A63A3A] dark:text-[#FCA5A5] space-y-1">
              <div className="font-mono font-bold">
                {deleteError.code} {deleteError.errno ? `• errno ${deleteError.errno}` : ''}
              </div>
              <div className="font-semibold">{deleteError.message}</div>
              {deleteError.detail && (
                <div className="font-mono text-[10px] opacity-90">{deleteError.detail}</div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-md border border-[#E8E7E2] dark:border-[#32353B] font-semibold"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 rounded-md bg-[#A63A3A] hover:bg-[#8E2F2F] text-white font-semibold"
            >
              Execute DELETE
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
