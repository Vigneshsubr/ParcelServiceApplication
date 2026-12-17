import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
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
  listShops,
  restoreShop,
  updateShop,
} from '../api/parcelApi';
import { CourierEmptyIllustration } from '../components/CourierIllustrations';
import SubmitTruckButton from '../components/SubmitTruckButton';
import TruckLoader from '../components/TruckLoader';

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

export default function ShopsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [showInactive, setShowInactive] = useState(true);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      listShops(search, { type: typeFilter, includeInactive: showInactive })
        .then((rows) => {
          if (!active) return;
          setShops(rows);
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
  }, [search, typeFilter, showInactive, reloadTick]);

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
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleShops.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '20px' }}>
                    {loading ? 'Loading shops...' : (
                      <CourierEmptyIllustration title="No shops found" subtitle="Add a new shop or adjust your search, type, or area filter." />
                    )}
                  </td>
                </tr>
              ) : (
                visibleShops.map((shop) => (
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
                    <td>
                      <span className={`badge ${shop.active ? 'badge-DELIVERED' : 'badge-RETURNED'}`}>
                        {shop.active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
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
                ))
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
    </div>
  );
}
