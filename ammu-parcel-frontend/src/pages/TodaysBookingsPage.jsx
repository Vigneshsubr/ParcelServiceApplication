import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileText,
  Filter,
  IndianRupee,
  MessageCircle,
  Package,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { listParcels } from '../api/parcelApi';
import { CourierEmptyIllustration } from '../components/CourierIllustrations';
import PhonePromptModal from '../components/PhonePromptModal';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import {
  buildWhatsAppUrl,
  extractTenDigitPhone,
  formatBookedDateTime,
} from '../utils/parcelReceipt';

const STATUS_FILTERS = ['ALL', 'BOOKED', 'OUT', 'DELIVERED', 'RETURNED'];
const PAYMENT_FILTERS = ['ALL', 'PAID', 'TOPAY', 'ACCOUNT'];

function offsetIsoDate(offsetDays = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function chunkIntoPages(items, size = 4) {
  const pages = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

export default function TodaysBookingsPage({ onOpenReceipt }) {
  const today = offsetIsoDate(0);
  const yesterday = offsetIsoDate(-1);

  const [date, setDate] = useState(today);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [parcels, setParcels] = useState([]);
  const [selectedNos, setSelectedNos] = useState([]);
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    listParcels({ date })
      .then((rows) => {
        if (!active) return;
        setParcels(rows);
        setSelectedNos((prev) =>
          prev.filter((no) => rows.some((r) => r.parcelNo === no))
        );
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load bookings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, reloadTick]);

  const areaOptions = useMemo(() => {
    const set = new Set(
      parcels.map((p) => (p.area || '').trim()).filter(Boolean)
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [parcels]);

  const visibleParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL' && p.paymentType !== paymentFilter) return false;
      if (areaFilter !== 'ALL' && (p.area || '').trim() !== areaFilter) return false;
      if (!q) return true;
      return (
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.receiverAddr || '').toLowerCase().includes(q) ||
        (p.deliveryBoy || '').toLowerCase().includes(q)
      );
    });
  }, [parcels, search, statusFilter, paymentFilter, areaFilter]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'ALL' ||
    paymentFilter !== 'ALL' ||
    areaFilter !== 'ALL';

  function resetFilters() {
    setSearch('');
    setStatusFilter('ALL');
    setPaymentFilter('ALL');
    setAreaFilter('ALL');
  }

  const totals = useMemo(() => {
    const amount = visibleParcels.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const boxes = visibleParcels.reduce((sum, p) => sum + Number(p.boxCount || 1), 0);
    const paid = visibleParcels.filter((p) => p.paymentType === 'PAID').length;
    const topay = visibleParcels.filter((p) => p.paymentType === 'TOPAY').length;
    const account = visibleParcels.filter((p) => p.paymentType === 'ACCOUNT').length;
    return { count: visibleParcels.length, amount, boxes, paid, topay, account };
  }, [visibleParcels]);

  const allSelected =
    visibleParcels.length > 0 && visibleParcels.every((p) => selectedNos.includes(p.parcelNo));

  const selectedParcels = useMemo(
    () => visibleParcels.filter((p) => selectedNos.includes(p.parcelNo)),
    [visibleParcels, selectedNos]
  );

  const printPages = useMemo(
    () => chunkIntoPages(selectedParcels, 4),
    [selectedParcels]
  );

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedNos([]);
    } else {
      setSelectedNos(visibleParcels.map((p) => p.parcelNo));
    }
  }

  function toggleRow(parcelNo) {
    setSelectedNos((prev) =>
      prev.includes(parcelNo) ? prev.filter((id) => id !== parcelNo) : [...prev, parcelNo]
    );
  }

  return (
    <div className="bookings-compact-page">
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Today&apos;s Bookings</h1>
          <p className="page-subtitle">
            Daily parcels, quick filters, and 4-per-page A4 bulk receipt print.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm btn-cta-animated"
          disabled={selectedParcels.length === 0}
          onClick={() => window.print()}
        >
          <Printer size={14} />
          Print Selected ({selectedParcels.length})
        </button>
      </div>

      {/* Tasty Compact Filter Bar */}
      <div className="card bookings-filter-card no-print">
        <div className="bookings-filter-top">
          <div className="bookings-presets">
            <div className="date-pill-group">
              <button
                type="button"
                className={`date-pill-btn ${date === today ? 'active' : ''}`}
                onClick={() => {
                  setLoading(true);
                  setDate(today);
                }}
              >
                Today
              </button>
              <button
                type="button"
                className={`date-pill-btn ${date === yesterday ? 'active' : ''}`}
                onClick={() => {
                  setLoading(true);
                  setDate(yesterday);
                }}
              >
                Yesterday
              </button>
            </div>

            <label className="bookings-date-pill" aria-label="Booking Date">
              <Calendar size={13} />
              <input
                type="date"
                className="bookings-date-input"
                aria-label="Booking Date"
                value={date}
                onChange={(e) => {
                  setLoading(true);
                  setDate(e.target.value);
                }}
              />
            </label>
          </div>

          <div className="bookings-search-actions">
            <div className="bookings-search-box">
              <Search size={13} className="bookings-search-icon" />
              <input
                className="input bookings-search-input"
                placeholder="Search parcel, shop, area, staff..."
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
              title="Refresh list"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bookings-filter-bottom">
          <div className="bookings-chip-group" role="group" aria-label="Filter by status">
            <span className="bookings-filter-label">
              <Filter size={12} />
              Status
            </span>
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                className={`filter-chip ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>

          <div className="bookings-dropdown-filters">
            <select
              className="select bookings-mini-select"
              aria-label="Filter by payment type"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              {PAYMENT_FILTERS.map((pt) => (
                <option key={pt} value={pt}>
                  {pt === 'ALL' ? 'Payment: All' : pt}
                </option>
              ))}
            </select>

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

            {hasActiveFilters && (
              <button
                type="button"
                className="bookings-clear-filters-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={11} />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error no-print" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="card no-print" style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <TruckLoader compact label="Loading bookings..." />
        </div>
      )}

      {/* Compact Single-Row Summary Strip */}
      <div className="bookings-mini-stats no-print">
        <div className="mini-stat-card">
          <span className="mini-stat-icon navy" aria-hidden="true">
            <ShoppingBag size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Bookings ({date})</div>
            <div className="mini-stat-val tabular">
              {totals.count}
              <span className="mini-stat-sub">
                Paid {totals.paid} • To-Pay {totals.topay} • Acct {totals.account}
              </span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card">
          <span className="mini-stat-icon slate" aria-hidden="true">
            <Package size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Total Boxes</div>
            <div className="mini-stat-val tabular">
              {totals.boxes}
              <span className="mini-stat-sub">Matching packages</span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card highlight">
          <span className="mini-stat-icon orange" aria-hidden="true">
            <IndianRupee size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Total Freight</div>
            <div className="mini-stat-val tabular orange">
              ₹{totals.amount.toFixed(2)}
              <span className="mini-stat-sub">Filtered total</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Print Selection Banner */}
      {selectedParcels.length > 0 && (
        <div className="bulk-selection-bar no-print">
          <div style={{ fontSize: '12px', fontWeight: 600 }}>
            <strong>{selectedParcels.length}</strong> receipt{selectedParcels.length === 1 ? '' : 's'} selected
            <span style={{ color: '#CBD5E1', marginLeft: '8px' }}>
              ({printPages.length} A4 page{printPages.length === 1 ? '' : 's'}, 4 per sheet)
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedNos([])}
            >
              <X size={12} />
              Clear
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm btn-cta-animated"
              onClick={() => window.print()}
            >
              <Printer size={12} />
              Print Selected
            </button>
          </div>
        </div>
      )}

      <div className="card no-print bookings-table-card">
        <div className="table-wrap">
          <table className="data-table bookings-table">
            <thead>
              <tr>
                <th style={{ width: '36px' }}>
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>Parcel No</th>
                <th>Route (Shop → Area)</th>
                <th>Boxes</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Booked By / Assigned</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {visibleParcels.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '20px' }}>
                    {loading ? 'Loading bookings...' : (
                      <CourierEmptyIllustration
                        title={hasActiveFilters ? 'No matching bookings' : `No bookings on ${date}`}
                        subtitle={
                          hasActiveFilters
                            ? 'Try resetting your status, payment, or area filter.'
                            : 'Book a parcel or pick another date to view shipments.'
                        }
                      />
                    )}
                  </td>
                </tr>
              ) : (
                visibleParcels.map((p) => {
                  const checked = selectedNos.includes(p.parcelNo);
                  return (
                    <tr key={p.parcelNo} style={checked ? { background: '#FFF7ED' } : undefined}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.parcelNo}`}
                          checked={checked}
                          onChange={() => toggleRow(p.parcelNo)}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="parcel-link-btn tabular"
                          onClick={() => onOpenReceipt(p.parcelNo)}
                        >
                          {p.parcelNo}
                        </button>
                        <div className="bookings-route-meta tabular">
                          {formatBookedDateTime(p.bookedDate)}
                        </div>
                      </td>
                      <td>
                        <div className="route-inline">
                          <strong>{p.shopName}</strong>
                          <ArrowRight size={11} color="#F97316" />
                          <span>{p.area}</span>
                        </div>
                        <div className="bookings-route-meta">
                          {p.receiverAddr} • By {p.broughtBy || 'Shop'}
                        </div>
                      </td>
                      <td className="tabular">{p.boxCount}</td>
                      <td className="tabular" style={{ fontWeight: 700 }}>
                        ₹{Number(p.amount).toFixed(2)}
                      </td>
                      <td>
                        <span className={`badge badge-${p.paymentType}`}>{p.paymentType}</span>
                        {p.paymentMode && (
                          <span className="bookings-pay-mode">{p.paymentMode}</span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: '11.5px', lineHeight: 1.4 }}>
                          <div>Booked: <strong>{p.bookedBy || p.broughtBy || '—'}</strong></div>
                          <div>Assigned: <strong>{p.assignedStaff || p.deliveryBoy || 'Unassigned'}</strong></div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-whatsapp btn-sm bookings-receipt-btn"
                            title="Send on WhatsApp"
                            onClick={() => {
                              const valid10 = extractTenDigitPhone(p.senderPhone);
                              if (!valid10) {
                                setPhonePromptParcel(p);
                                return;
                              }
                              window.open(buildWhatsAppUrl(p, valid10), '_blank', 'noopener,noreferrer');
                            }}
                          >
                            <MessageCircle size={12} />
                            WhatsApp
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm bookings-receipt-btn"
                            onClick={() => onOpenReceipt(p.parcelNo)}
                          >
                            <FileText size={12} />
                            Receipt
                          </button>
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

      {/* Bulk Print A4 Layout (4 receipts per A4 page, visible only during print) */}
      <div className="bulk-print-root" aria-hidden="true">
        {printPages.map((group, pageIdx) => (
          <div key={pageIdx} className="a4-print-page">
            {group.map((p) => (
              <div key={p.parcelNo} className="a4-receipt-card">
                <div className="a4-receipt-head">
                  <div>
                    <div className="a4-brand">AMMU PARCEL SERVICE</div>
                    <div className="a4-date tabular">Booked: {formatBookedDateTime(p.bookedDate)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="a4-parcel-no tabular">{p.parcelNo}</div>
                    <div className="a4-status">{p.status}</div>
                  </div>
                </div>

                <div className="a4-receipt-body">
                  <div>
                    <strong>Shop:</strong> {p.shopName}
                  </div>
                  <div>
                    <strong>Brought By:</strong> {p.broughtBy || 'Shop'}
                    {p.senderPhone ? ` (${p.senderPhone})` : ''}
                  </div>
                  <div>
                    <strong>To:</strong> {p.receiverAddr}, {p.area}
                  </div>
                  <div>
                    <strong>Boxes:</strong> <span className="tabular">{p.boxCount}</span> &nbsp;|&nbsp;{' '}
                    <strong>Staff:</strong> {p.deliveryBoy || 'Unassigned'}
                  </div>
                </div>

                <div className="a4-receipt-foot">
                  <span>
                    {p.paymentType}
                    {p.paymentMode ? ` (${p.paymentMode})` : p.paymentType === 'ACCOUNT' ? ' (Pending)' : ' (Due)'}
                  </span>
                  <strong className="tabular" style={{ fontSize: '15px' }}>
                    ₹{Number(p.amount).toFixed(2)}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {phonePromptParcel && (
        <PhonePromptModal
          parcel={phonePromptParcel}
          onClose={() => setPhonePromptParcel(null)}
          onSaved={(updated) => {
            setParcels((prev) =>
              prev.map((row) => (row.parcelNo === updated.parcelNo ? updated : row))
            );
            setPhonePromptParcel(null);
            window.open(buildWhatsAppUrl(updated, updated.senderPhone), '_blank', 'noopener,noreferrer');
          }}
        />
      )}
    </div>
  );
}
