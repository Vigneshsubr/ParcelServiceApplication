import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  createShop,
  deleteShop,
  getShopStatement,
  listShopAccounts,
  listShops,
  recordShopPayment,
  restoreShop,
  updateShop,
} from '../api/parcelApi';
import { CourierEmptyIllustration } from '../components/CourierIllustrations';
import StatusBadge from '../components/StatusBadge';
import SubmitTruckButton from '../components/SubmitTruckButton';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const AREA_OPTIONS = [
  'Ammapet',
  'Shevapet',
  'Hasthampatti',
  'Suramangalam',
  'Gugai',
  'Fairlands',
  'Omalur',
  'Kadayampatti',
  'Pannapatti',
  'Chinna Tirupathi',
  'Tharamangalam',
];

const SHOP_TYPE_TABS = [
  { id: '', label: 'All Types' },
  { id: 'PICKUP', label: 'Pickup' },
  { id: 'DELIVERY', label: 'Delivery' },
  { id: 'BOTH', label: 'Both' },
];

const EMPTY_FORM = {
  name: '',
  shopType: 'BOTH',
  phone: '',
  area: '',
  address: '',
};

export default function ShopsPage({ user }) {
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [showInactive, setShowInactive] = useState(true);
  const [shops, setShops] = useState([]);
  const [accountMap, setAccountMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Shop ACCOUNT Ledger Statement & Payment Allocation modal (Admin)
  const [statementOpen, setStatementOpen] = useState(false);
  const [statementData, setStatementData] = useState(null);
  const [selectedParcelNos, setSelectedParcelNos] = useState([]);
  const [shopPayAmount, setShopPayAmount] = useState('');
  const [shopPayMode, setShopPayMode] = useState('CASH');
  const [shopPayNotes, setShopPayNotes] = useState('');
  const [savingShopPay, setSavingShopPay] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      Promise.all([
        listShops(search, { type: typeFilter, includeInactive: showInactive }),
        isAdmin ? listShopAccounts(search).catch(() => []) : Promise.resolve([]),
      ])
        .then(([rows, acctRows]) => {
          if (!active) return;
          setShops(rows);
          const nextMap = {};
          (acctRows || []).forEach((a) => {
            nextMap[String(a.shopName || '').trim().toLowerCase()] = a;
          });
          setAccountMap(nextMap);
          setError('');
        })
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load shops.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 140);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, typeFilter, showInactive, reloadTick, isAdmin]);

  const areaOptions = useMemo(() => {
    const set = new Set(shops.map((s) => (s.area || '').trim()).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [shops]);

  const visibleShops = useMemo(() => {
    if (areaFilter === 'ALL') return shops;
    return shops.filter((s) => (s.area || '').trim() === areaFilter);
  }, [shops, areaFilter]);

  const stats = useMemo(() => {
    const activeCount = visibleShops.filter((s) => s.active).length;
    const inactiveCount = visibleShops.length - activeCount;
    const parcelCount = visibleShops.reduce((sum, s) => sum + Number(s.parcelCount || 0), 0);
    return { total: visibleShops.length, activeCount, inactiveCount, parcelCount };
  }, [visibleShops]);

  const hasActiveFilters = Boolean(
    search.trim() || typeFilter || areaFilter !== 'ALL' || !showInactive
  );

  async function openShopStatement(shop) {
    setError('');
    try {
      const data = await getShopStatement(shop.id, shop.name);
      setStatementData(data);
      const unpaid = (data.accountParcels || []).filter((p) => Number(p.outstandingAmount || 0) > 0);
      setSelectedParcelNos([]);
      setShopPayAmount(
        unpaid.length > 0 ? String(Number(data.summary?.outstandingBalance || 0).toFixed(2)) : ''
      );
      setShopPayMode('CASH');
      setShopPayNotes('');
      setStatementOpen(true);
    } catch (err) {
      setError(err.message || 'Failed to load shop statement.');
    }
  }

  async function handleRecordShopPayment(e) {
    e.preventDefault();
    if (!statementData?.summary) return;
    setSavingShopPay(true);
    setError('');
    try {
      const updated = await recordShopPayment({
        shopId: statementData.summary.shopId || null,
        shopName: statementData.summary.shopName,
        amount: Number(shopPayAmount),
        paymentMode: shopPayMode,
        parcelNos: selectedParcelNos.length > 0 ? selectedParcelNos : null,
        notes: shopPayNotes.trim() || null,
        idempotencyKey: `SHP-${statementData.summary.shopName}-${Date.now()}`,
      });
      setStatementData(updated);
      setSelectedParcelNos([]);
      const rem = Number(updated.summary?.outstandingBalance || 0);
      setShopPayAmount(rem > 0 ? String(rem.toFixed(2)) : '');
      setShopPayNotes('');
      setNotice(`Recorded ₹${Number(shopPayAmount).toFixed(2)} shop payment for ${statementData.summary.shopName}.`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Failed to record shop payment.');
    } finally {
      setSavingShopPay(false);
    }
  }

  function openAddModal() {
    setEditingShop(null);
    setForm(EMPTY_FORM);
    setModalError('');
    setModalOpen(true);
  }

  function openEditModal(shop) {
    setEditingShop(shop);
    setForm({
      name: shop.name || '',
      shopType: shop.shopType || 'BOTH',
      phone: shop.phone || '',
      area: shop.area || '',
      address: shop.address || '',
    });
    setModalError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        shopType: form.shopType,
        phone: form.phone.trim() || null,
        area: form.area.trim() || null,
        address: form.address.trim() || null,
      };
      if (editingShop) {
        await updateShop(editingShop.id, payload);
        setNotice(`Updated shop "${payload.name}".`);
      } else {
        await createShop(payload);
        setNotice(`Added shop "${payload.name}".`);
      }
      setModalOpen(false);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setModalError(err.message || 'Failed to save shop.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(shop) {
    setError('');
    setNotice('');
    try {
      const res = await deleteShop(shop.id);
      setNotice(res.message || (res.inactivated ? `${shop.name} marked inactive.` : `${shop.name} deleted.`));
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Failed to delete shop.');
    }
  }

  async function handleRestore(shop) {
    setError('');
    setNotice('');
    try {
      await restoreShop(shop.id);
      setNotice(`Restored shop "${shop.name}".`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Failed to restore shop.');
    }
  }

  return (
    <div className="bookings-compact-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Shops</h1>
          <p className="page-subtitle">
            Manage Pickup &amp; Delivery shops. Shops with parcels become inactive instead of deleted.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm btn-cta-animated" onClick={openAddModal}>
          <Plus size={14} />
          Add Shop
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setNotice('')}>
            OK
          </button>
        </div>
      )}

      {/* Tasty Compact Filter Bar */}
      <div className="card bookings-filter-card">
        <div className="bookings-filter-top">
          <div className="bookings-chip-group" role="tablist" aria-label="Filter by shop type">
            <span className="bookings-filter-label">
              <Filter size={12} />
              Type
            </span>
            {SHOP_TYPE_TABS.map((t) => (
              <button
                key={t.id || 'all'}
                type="button"
                role="tab"
                aria-selected={typeFilter === t.id}
                className={`filter-chip ${typeFilter === t.id ? 'active' : ''}`}
                onClick={() => setTypeFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="bookings-search-actions">
            <div className="bookings-search-box">
              <Search size={13} className="bookings-search-icon" />
              <input
                className="input bookings-search-input"
                placeholder="Search shop, area, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="bookings-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm btn-reset-animated"
              disabled={loading}
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bookings-filter-bottom">
          <div className="bookings-dropdown-filters">
            <select
              className="select bookings-mini-select"
              aria-label="Filter by area"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              <option value="ALL">Area: All ({areaOptions.length})</option>
              {areaOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <div className="date-pill-group">
              <button
                type="button"
                className={`date-pill-btn ${showInactive ? 'active' : ''}`}
                onClick={() => setShowInactive(true)}
              >
                All Status
              </button>
              <button
                type="button"
                className={`date-pill-btn ${!showInactive ? 'active' : ''}`}
                onClick={() => setShowInactive(false)}
              >
                Active Only
              </button>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="bookings-clear-filters-btn"
              onClick={() => {
                setSearch('');
                setTypeFilter('');
                setAreaFilter('ALL');
                setShowInactive(true);
              }}
            >
              <RotateCcw size={11} />
              Reset
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="card" style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <TruckLoader compact label="Loading shops..." />
        </div>
      )}

      {/* Compact Summary Strip */}
      <div className="bookings-mini-stats">
        <div className="mini-stat-card">
          <span className="mini-stat-icon navy" aria-hidden="true">
            <Store size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Listed Shops</div>
            <div className="mini-stat-val tabular">
              {stats.total}
              <span className="mini-stat-sub">
                Active {stats.activeCount} • Inactive {stats.inactiveCount}
              </span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card">
          <span className="mini-stat-icon green" aria-hidden="true">
            <CheckCircle2 size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Active Accounts</div>
            <div className="mini-stat-val tabular green">
              {stats.activeCount}
              <span className="mini-stat-sub">Ready for booking</span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card highlight">
          <span className="mini-stat-icon orange" aria-hidden="true">
            <Package size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Linked Parcels</div>
            <div className="mini-stat-val tabular orange">
              {stats.parcelCount}
              <span className="mini-stat-sub">Across shown shops</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Shops Table */}
      <div className="card bookings-table-card">
        <div className="table-wrap bookings-table-scroll">
          <table className="data-table bookings-table">
            <thead>
              <tr>
                <th>Shop Name</th>
                <th>Type</th>
                <th>Phone</th>
                <th>Area</th>
                <th>Address</th>
                <th>Parcels</th>
                {isAdmin && <th>Account Due</th>}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleShops.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ padding: '20px' }}>
                    {loading ? 'Loading shops...' : (
                      <CourierEmptyIllustration title="No shops found" subtitle="Add a new shop or adjust your search, type, or area filter." />
                    )}
                  </td>
                </tr>
              ) : (
                visibleShops.map((shop) => {
                  const acct = accountMap[String(shop.name || '').trim().toLowerCase()];
                  const due = Number(acct?.outstandingBalance || 0);
                  return (
                  <tr key={shop.id} style={{ opacity: shop.active ? 1 : 0.65 }}>
                    <td style={{ fontWeight: 700 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <Store size={13} color="#F97316" />
                        <span>{shop.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-shop-${shop.shopType || 'BOTH'}`}>
                        {shop.shopType || 'BOTH'}
                      </span>
                    </td>
                    <td className="tabular">{shop.phone || '—'}</td>
                    <td>{shop.area || '—'}</td>
                    <td>{shop.address || '—'}</td>
                    <td className="tabular">{shop.parcelCount}</td>
                    {isAdmin && (
                      <td className="tabular">
                        <strong style={{ color: due > 0 ? '#EA580C' : '#15803D' }}>
                          ₹{due.toFixed(2)}
                        </strong>
                      </td>
                    )}
                    <td>
                      <span className={`badge ${shop.active ? 'badge-DELIVERED' : 'badge-RETURNED'}`}>
                        {shop.active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        {isAdmin && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm delivery-act-btn"
                            onClick={() => openShopStatement(shop)}
                          >
                            <IndianRupee size={12} />
                            Ledger
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm delivery-act-btn"
                          onClick={() => openEditModal(shop)}
                        >
                          <Pencil size={12} />
                          Edit
                        </button>
                        {shop.active ? (
                          <button
                            type="button"
                            className="btn btn-sm delivery-act-btn delivery-btn-return"
                            onClick={() => handleDelete(shop)}
                            title={shop.parcelCount > 0 ? 'Mark Inactive (has parcels)' : 'Delete Shop'}
                          >
                            <Trash2 size={12} />
                            {shop.parcelCount > 0 ? 'Deactivate' : 'Delete'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm delivery-act-btn delivery-btn-deliver"
                            onClick={() => handleRestore(shop)}
                          >
                            <RotateCcw size={12} />
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={editingShop ? 'Edit Shop' : 'Add Shop'}>
          <div className="glass-card modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--navy-primary)' }}>
                {editingShop ? 'Edit Shop' : 'Add New Shop'}
              </h2>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            {modalError && (
              <div className="alert alert-error" style={{ marginBottom: '12px' }}>
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="shopFormName">
                  Shop Name *
                </label>
                <input
                  id="shopFormName"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-field">
                <span className="form-label">Shop Type *</span>
                <div className="seg-group">
                  {['PICKUP', 'DELIVERY', 'BOTH'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`seg-btn ${form.shopType === t ? 'active' : ''}`}
                      onClick={() => setForm((f) => ({ ...f, shopType: t }))}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="shopFormPhone">
                  Phone
                </label>
                <input
                  id="shopFormPhone"
                  type="tel"
                  className="input"
                  placeholder="e.g., 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="shopFormArea">
                  Area
                </label>
                <input
                  id="shopFormArea"
                  list="shops-page-areas"
                  className="input"
                  value={form.area}
                  onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                />
                <datalist id="shops-page-areas">
                  {AREA_OPTIONS.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="shopFormAddress">
                  Address
                </label>
                <input
                  id="shopFormAddress"
                  className="input"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <SubmitTruckButton type="submit" className="btn btn-primary" loading={saving} loadingLabel="Saving...">
                  Save Shop
                </SubmitTruckButton>
              </div>
            </form>
          </div>
        </div>
      )}
      {statementOpen && statementData && (
        <div className="modal-backdrop" onClick={() => setStatementOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '680px', width: '95vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--navy-primary)' }}>
                  Shop ACCOUNT Ledger — {statementData.summary?.shopName}
                </h2>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Total Bookings: {statementData.summary?.totalBookings} • ACCOUNT Parcels: {statementData.summary?.accountParcelCount}
                </div>
              </div>
              <button type="button" className="btn btn-xs btn-outline" onClick={() => setStatementOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
              <div className="kpi-card">
                <div className="kpi-label">Total ACCOUNT Billed</div>
                <div className="kpi-value tabular" style={{ fontSize: '17px' }}>₹{Number(statementData.summary?.totalAccountAmount || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Paid by Shop</div>
                <div className="kpi-value tabular" style={{ fontSize: '17px', color: '#15803D' }}>₹{Number(statementData.summary?.totalPaidAmount || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card" style={{ background: 'var(--orange-light)', borderColor: '#F97316' }}>
                <div className="kpi-label">Shop Outstanding</div>
                <div className="kpi-value tabular" style={{ fontSize: '17px', color: '#B44B00' }}>₹{Number(statementData.summary?.outstandingBalance || 0).toFixed(2)}</div>
              </div>
            </div>

            {Number(statementData.summary?.outstandingBalance || 0) > 0 && (
              <form onSubmit={handleRecordShopPayment} style={{ background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', marginBottom: '14px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <strong style={{ width: '100%', fontSize: '12.5px' }}>
                  Collect Shop ACCOUNT Payment ({selectedParcelNos.length > 0 ? `${selectedParcelNos.length} selected parcel(s)` : 'FIFO all unpaid ACCOUNT parcels'})
                </strong>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={statementData.summary?.outstandingBalance}
                  className="input tabular"
                  style={{ width: '140px' }}
                  placeholder="Amount ₹"
                  value={shopPayAmount}
                  onChange={(e) => setShopPayAmount(e.target.value)}
                  required
                />
                <select className="input" style={{ width: '130px' }} value={shopPayMode} onChange={(e) => setShopPayMode(e.target.value)}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
                <input
                  className="input"
                  style={{ flex: 1, minWidth: '140px' }}
                  placeholder="Receipt notes (optional)"
                  value={shopPayNotes}
                  onChange={(e) => setShopPayNotes(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingShopPay}>
                  {savingShopPay ? 'Allocating...' : 'Record Payment'}
                </button>
              </form>
            )}

            <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>ACCOUNT Parcels ({(statementData.accountParcels || []).length})</h3>
            <div className="table-wrap" style={{ maxHeight: '200px', marginBottom: '14px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>Parcel</th>
                    <th>Amount</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Collection</th>
                  </tr>
                </thead>
                <tbody>
                  {(statementData.accountParcels || []).length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '12px' }}>No ACCOUNT parcels for this shop.</td></tr>
                  ) : (
                    statementData.accountParcels.map((ap) => {
                      const unpaid = Number(ap.outstandingAmount || 0) > 0;
                      const checked = selectedParcelNos.includes(ap.parcelNo);
                      return (
                        <tr key={ap.parcelNo}>
                          <td>
                            {unpaid && (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setSelectedParcelNos((prev) =>
                                    e.target.checked ? [...prev, ap.parcelNo] : prev.filter((x) => x !== ap.parcelNo)
                                  );
                                }}
                              />
                            )}
                          </td>
                          <td><strong>{ap.parcelNo}</strong> <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>({ap.area})</span></td>
                          <td className="tabular">₹{Number(ap.amount || 0).toFixed(2)}</td>
                          <td className="tabular">₹{Number(ap.paidAmount || 0).toFixed(2)}</td>
                          <td className="tabular" style={{ color: unpaid ? '#EA580C' : '#15803D', fontWeight: 700 }}>
                            ₹{Number(ap.outstandingAmount || 0).toFixed(2)}
                          </td>
                          <td><StatusBadge status={ap.collectionStatus} /></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>Shop Payment History ({(statementData.payments || []).length})</h3>
            <div className="table-wrap" style={{ maxHeight: '160px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Allocated Parcels</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(statementData.payments || []).length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '12px' }}>No shop payments recorded yet.</td></tr>
                  ) : (
                    statementData.payments.map((sp) => (
                      <tr key={sp.id}>
                        <td><strong>{sp.paymentRef}</strong></td>
                        <td className="tabular">₹{Number(sp.amount || 0).toFixed(2)}</td>
                        <td>{sp.paymentMode}</td>
                        <td style={{ fontSize: '11px' }}>
                          {(sp.allocations || []).map((a) => `${a.parcelNo}:₹${Number(a.allocatedAmount).toFixed(0)}`).join(', ') || '—'}
                        </td>
                        <td style={{ fontSize: '11px' }}>{formatBookedDateTime(sp.paidAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
