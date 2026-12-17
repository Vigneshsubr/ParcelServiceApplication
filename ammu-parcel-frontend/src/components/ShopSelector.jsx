import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, Store, X } from 'lucide-react';
import { createShop, listShops } from '../api/parcelApi';
import SubmitTruckButton from './SubmitTruckButton';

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

export default function ShopSelector({
  id = 'shopName',
  value,
  shopType = 'PICKUP',
  placeholder = 'Search or select shop...',
  required = false,
  onSelectShop,
}) {
  const [open, setOpen] = useState(false);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [newShop, setNewShop] = useState({
    name: '',
    shopType,
    phone: '',
    area: '',
    address: '',
  });
  const [savingShop, setSavingShop] = useState(false);
  const [shopError, setShopError] = useState('');

  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      listShops(value, { type: shopType })
        .then((rows) => {
          if (active) setShops(rows);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value, shopType]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const trimmed = (value || '').trim();
  const hasExactMatch = shops.some(
    (s) => s.name.toLowerCase() === trimmed.toLowerCase()
  );

  function openNewShopModal() {
    setOpen(false);
    setShopError('');
    setNewShop({
      name: trimmed,
      shopType,
      phone: '',
      area: '',
      address: '',
    });
    setModalOpen(true);
  }

  async function handleSaveNewShop(e) {
    e.preventDefault();
    setShopError('');
    setSavingShop(true);
    try {
      const created = await createShop({
        name: newShop.name.trim(),
        shopType: newShop.shopType,
        phone: newShop.phone.trim() || null,
        area: newShop.area.trim() || null,
        address: newShop.address.trim() || null,
      });
      setShops((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      onSelectShop(created);
      setModalOpen(false);
    } catch (err) {
      setShopError(err.message || 'Failed to add shop.');
    } finally {
      setSavingShop(false);
    }
  }

  return (
    <div ref={containerRef} className={`shop-selector-wrap ${open ? 'is-open' : ''}`}>
      <div className="shop-input-wrap">
        <input
          id={id}
          className="input shop-selector-input"
          placeholder={placeholder}
          value={value}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onSelectShop({ name: e.target.value, phone: '', area: '', address: '' }, true);
            setOpen(true);
          }}
          required={required}
        />
        <button
          type="button"
          className="shop-chevron-btn"
          aria-label="Toggle shop list"
          onClick={() => setOpen((o) => !o)}
        >
          <ChevronDown size={15} />
        </button>
      </div>

      {open && (
        <div className="shop-dropdown" role="listbox">
          {loading && shops.length === 0 ? (
            <div className="shop-dropdown-empty">Searching shops...</div>
          ) : shops.length === 0 ? (
            <div className="shop-dropdown-empty">No matching shop found.</div>
          ) : (
            shops.map((shop) => (
              <button
                key={shop.id}
                type="button"
                className="shop-dropdown-item"
                onClick={() => {
                  onSelectShop(shop);
                  setOpen(false);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Store size={14} color="#F97316" />
                  <span style={{ fontWeight: 600 }}>{shop.name}</span>
                </div>
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  {[shop.area, shop.phone].filter(Boolean).join(' • ')}
                </span>
              </button>
            ))
          )}

          {!hasExactMatch && (
            <button
              type="button"
              className="shop-dropdown-add"
              onClick={openNewShopModal}
            >
              <Plus size={15} />
              <span>
                + Add new shop{trimmed ? ` "${trimmed}"` : ''}
              </span>
            </button>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add New Shop">
          <div className="glass-card modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--navy-primary)' }}>Add New Shop</h2>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            {shopError && (
              <div className="alert alert-error" style={{ marginBottom: '12px' }}>
                <span>{shopError}</span>
              </div>
            )}

            <form onSubmit={handleSaveNewShop} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-field">
                <label className="form-label" htmlFor={`${id}-new-name`}>
                  Shop Name *
                </label>
                <input
                  id={`${id}-new-name`}
                  className="input"
                  value={newShop.name}
                  onChange={(e) => setNewShop((s) => ({ ...s, name: e.target.value }))}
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
                      className={`seg-btn ${newShop.shopType === t ? 'active' : ''}`}
                      onClick={() => setNewShop((s) => ({ ...s, shopType: t }))}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor={`${id}-new-phone`}>
                  Phone
                </label>
                <input
                  id={`${id}-new-phone`}
                  type="tel"
                  className="input"
                  placeholder="e.g., 9876543210"
                  value={newShop.phone}
                  onChange={(e) => setNewShop((s) => ({ ...s, phone: e.target.value }))}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor={`${id}-new-area`}>
                  Area
                </label>
                <input
                  id={`${id}-new-area`}
                  list={`${id}-new-area-list`}
                  className="input"
                  placeholder="e.g., Omalur"
                  value={newShop.area}
                  onChange={(e) => setNewShop((s) => ({ ...s, area: e.target.value }))}
                />
                <datalist id={`${id}-new-area-list`}>
                  {AREA_OPTIONS.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor={`${id}-new-addr`}>
                  Address
                </label>
                <input
                  id={`${id}-new-addr`}
                  className="input"
                  placeholder="Shop street / landmark"
                  value={newShop.address}
                  onChange={(e) => setNewShop((s) => ({ ...s, address: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <SubmitTruckButton type="submit" className="btn btn-primary" loading={savingShop} loadingLabel="Saving...">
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
