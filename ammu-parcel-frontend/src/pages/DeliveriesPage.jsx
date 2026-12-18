import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  FileText,
  Filter,
  IndianRupee,
  Package,
  RotateCcw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import {
  cancelParcel,
  confirmParcelDelivery,
  listParcels,
  updateParcelStatus,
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

const PAYMENT_FILTERS = ['ALL', 'PAID', 'TOPAY', 'ACCOUNT'];
const FAILURE_REASONS = ['Customer Unavailable', 'Customer Refused', 'Wrong Address', 'Other'];

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'BOOKED', label: 'Booked' },
  { id: 'FAILED', label: 'Failed' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'RETURN_REQUESTED', label: 'Return Req' },
  { id: 'RETURN_APPROVED', label: 'Return Approved' },
];

export default function DeliveriesPage({
  user,
  onOpenReceipt,
  searchQuery = '',
  selectedArea = 'All Areas',
}) {
  const isStaff = String(user?.role || '').toUpperCase() === 'STAFF';
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const [search, setSearch] = useState(searchQuery);
  const [date, setDate] = useState('');
  const [area, setArea] = useState(selectedArea === 'All Areas' ? '' : selectedArea);
  const [status, setStatus] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  // TOPAY modal prompt state when marking DELIVERED
  const [topayPromptParcel, setTopayPromptParcel] = useState(null);
  // Fail reason prompt modal state
  const [failPromptParcel, setFailPromptParcel] = useState(null);
  const [failReason, setFailReason] = useState('Customer Unavailable');
  const [failNotes, setFailNotes] = useState('');

  useEffect(() => {
    let active = true;
    listParcels({ area, date, assignedToMe: isStaff })
      .then((data) => {
        if (!active) return;
        setParcels(data || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load deliveries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [area, date, isStaff, reloadTick]);

  const statusCounts = useMemo(() => {
    const counts = {
      '': parcels.length,
      BOOKED: 0,
      FAILED: 0,
      DELIVERED: 0,
      RETURN_REQUESTED: 0,
      RETURN_APPROVED: 0,
    };
    parcels.forEach((p) => {
      if (counts[p.status] !== undefined) {
        counts[p.status] += 1;
      }
    });
    return counts;
  }, [parcels]);

  const visibleParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (status && p.status !== status) return false;
      if (paymentFilter !== 'ALL' && p.paymentType !== paymentFilter) return false;
      if (!q) return true;
      return (
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.receiverAddr || '').toLowerCase().includes(q) ||
        (p.bookedBy || '').toLowerCase().includes(q) ||
        (p.assignedStaff || p.deliveryBoy || '').toLowerCase().includes(q)
      );
    });
  }, [parcels, search, status, paymentFilter]);

  const summary = useMemo(() => {
    const amount = visibleParcels.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const activeCount = visibleParcels.filter(
      (p) => p.status === 'BOOKED' || p.status === 'FAILED'
    ).length;
    const deliveredCount = visibleParcels.filter((p) => p.status === 'DELIVERED').length;
    return { count: visibleParcels.length, amount, activeCount, deliveredCount };
  }, [visibleParcels]);

  const hasActiveFilters = Boolean(
    search.trim() || status || area || date || paymentFilter !== 'ALL'
  );

  async function handleMarkDelivered(parcel, paymentMode = null) {
    if (parcel.paymentType === 'TOPAY' && !parcel.paymentMode && !paymentMode) {
      setTopayPromptParcel(parcel);
      return;
    }
    setBusyId(parcel.parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await updateParcelStatus(
        parcel.parcelNo,
        'DELIVERED',
        parcel.paymentType === 'ACCOUNT' ? null : paymentMode
      );
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setTopayPromptParcel(null);
      setNotice(`${parcel.parcelNo} marked DELIVERED.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handleConfirmFail(e) {
    e.preventDefault();
    if (!failPromptParcel) return;
    setBusyId(failPromptParcel.parcelNo);
    setError('');
    setNotice('');
    try {
      await confirmParcelDelivery(failPromptParcel.parcelNo, {
        status: 'FAILED',
        failureReason: failReason,
        notes: failNotes.trim() || null,
        idempotencyKey: `DL-FAIL-${failPromptParcel.parcelNo}-${Date.now()}`,
      });
      setFailPromptParcel(null);
      setFailNotes('');
      setNotice(`${failPromptParcel.parcelNo} marked FAILED (${failReason}) and queued for review/reschedule.`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handleCancelParcel(parcel) {
    const reason = window.prompt(`Enter cancellation reason for ${parcel.parcelNo}:`);
    if (!reason || !reason.trim()) return;
    setBusyId(parcel.parcelNo);
    setError('');
    try {
      const updated = await cancelParcel(parcel.parcelNo, reason.trim());
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setNotice(`${parcel.parcelNo} cancelled.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  function renderMainButton(parcel) {
    const isBusy = busyId === parcel.parcelNo;
    const isDeliverable =
      parcel.status === 'BOOKED' ||
      parcel.status === 'FAILED' ||
      parcel.status === 'RETURN_REJECTED' ||
      parcel.status === 'PICKED_UP' ||
      parcel.status === 'IN_TRANSIT' ||
      parcel.status === 'OUT';

    if (isDeliverable) {
      return (
        <div style={{ display: 'inline-flex', gap: '5px', flexWrap: 'wrap' }}>
          <SubmitTruckButton
            type="button"
            className="btn btn-sm delivery-act-btn delivery-btn-deliver"
            loading={isBusy}
            loadingLabel="Saving..."
            onClick={() => handleMarkDelivered(parcel)}
          >
            <Check size={12} />
            Delivered
          </SubmitTruckButton>
          <button
            type="button"
            className="btn btn-sm delivery-act-btn delivery-btn-return"
            disabled={isBusy}
            onClick={() => {
              setFailReason('Customer Unavailable');
              setFailNotes('');
              setFailPromptParcel(parcel);
            }}
          >
            <AlertTriangle size={12} />
            Failed
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-outline btn-xs" onClick={() => handleCancelParcel(parcel)}>
              Cancel
            </button>
          )}
        </div>
      );
    }
    return (
      <button
        type="button"
        className="btn btn-secondary btn-sm bookings-receipt-btn"
        onClick={() => onOpenReceipt(parcel.parcelNo)}
      >
        <FileText size={12} />
        Receipt
      </button>
    );
  }

  function renderStaffCell(parcel) {
    return (
      <div style={{ fontSize: '11.5px', lineHeight: 1.45 }}>
        <div>
          <span style={{ color: 'var(--text-secondary)' }}>Booked: </span>
          <strong>{parcel.bookedBy || parcel.broughtBy || '—'}</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-secondary)' }}>Assigned: </span>
          <strong style={{ color: 'var(--navy-primary)' }}>
            {parcel.assignedStaff || parcel.deliveryBoy || 'Unassigned'}
          </strong>
        </div>
      </div>
    );
  }

  return (
    <div className="bookings-compact-page delivery-compact-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery List</h1>
          <p className="page-subtitle">
            {isStaff
              ? 'Parcels assigned to you via Daily Staff Assignment. Confirm Delivered or log Failed deliveries.'
              : 'Track Booked, Delivered, and Failed parcels. Use Daily Staff Assignment to assign delivery staff by date.'}
          </p>
        </div>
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

      {/* Tasty Compact Filter Bar (matching Today's Bookings) */}
      <div className="card bookings-filter-card">
        <div className="bookings-filter-top">
          <div className="bookings-chip-group" role="tablist" aria-label="Filter by Status">
            <span className="bookings-filter-label">
              <Filter size={12} />
              Queue
            </span>
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id || 'all'}
                type="button"
                role="tab"
                aria-selected={status === tab.id}
                className={`filter-chip ${status === tab.id ? 'active' : ''}`}
                onClick={() => setStatus(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="chip-mini-count tabular">{statusCounts[tab.id] || 0}</span>
              </button>
            ))}
          </div>

          <div className="bookings-search-actions">
            <div className="bookings-search-box">
              <Search size={13} className="bookings-search-icon" />
              <input
                id="del-search"
                className="input bookings-search-input"
                placeholder="Search parcel, shop, or staff..."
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
          </div>
        </div>

        <div className="bookings-filter-bottom">
          <div className="bookings-dropdown-filters">
            <label className="bookings-date-pill" htmlFor="del-date" title="Filter by booked date">
              <Calendar size={13} />
              <input
                id="del-date"
                type="date"
                className="bookings-date-input"
                aria-label="Booked Date"
                value={date}
                onChange={(e) => {
                  setLoading(true);
                  setDate(e.target.value);
                }}
              />
            </label>

            <select
              id="del-area"
              className="select bookings-mini-select"
              aria-label="Filter by Area"
              value={area}
              onChange={(e) => {
                setLoading(true);
                setArea(e.target.value);
              }}
            >
              <option value="">Area: All</option>
              {AREA_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              className="select bookings-mini-select"
              aria-label="Filter by Payment"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              {PAYMENT_FILTERS.map((pt) => (
                <option key={pt} value={pt}>
                  {pt === 'ALL' ? 'Payment: All' : pt}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="bookings-clear-filters-btn"
              onClick={() => {
                setSearch('');
                setStatus('');
                setPaymentFilter('ALL');
                if (area || date) setLoading(true);
                setArea('');
                setDate('');
              }}
            >
              <RotateCcw size={11} />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="card" style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <TruckLoader compact label="Loading deliveries..." />
        </div>
      )}

      {/* Compact Single-Row Dispatch Summary Strip */}
      <div className="bookings-mini-stats">
        <div className="mini-stat-card">
          <span className="mini-stat-icon navy" aria-hidden="true">
            <Package size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Matching Parcels</div>
            <div className="mini-stat-val tabular">
              {summary.count}
              <span className="mini-stat-sub">Delivered {summary.deliveredCount}</span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card">
          <span className="mini-stat-icon slate" aria-hidden="true">
            <Truck size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Active Dispatch</div>
            <div className="mini-stat-val tabular">
              {summary.activeCount}
              <span className="mini-stat-sub">Booked + Failed</span>
            </div>
          </div>
        </div>

        <div className="mini-stat-card highlight">
          <span className="mini-stat-icon orange" aria-hidden="true">
            <IndianRupee size={14} />
          </span>
          <div>
            <div className="mini-stat-label">Listed Freight</div>
            <div className="mini-stat-val tabular orange">
              ₹{summary.amount.toFixed(2)}
              <span className="mini-stat-sub">Filtered sum</span>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Dispatch Table */}
      <div className="card delivery-desktop-table bookings-table-card">
        <div className="table-wrap">
          <table className="data-table bookings-table">
            <thead>
              <tr>
                <th>Parcel</th>
                <th>Route (Shop → Area)</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Staff</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleParcels.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '20px' }}>
                    {loading ? 'Loading parcels...' : (
                      <CourierEmptyIllustration
                        title={isStaff ? 'No deliveries assigned to you' : 'No matching deliveries'}
                        subtitle={isStaff ? 'Admin must assign a delivery date to you in Daily Staff Assignment.' : 'Try clearing your search, date, area, or status filter.'}
                      />
                    )}
                  </td>
                </tr>
              ) : (
                visibleParcels.map((p) => (
                  <tr key={p.parcelNo}>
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
                        {p.receiverAddr}
                      </div>
                    </td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      ₹{Number(p.amount).toFixed(2)}
                    </td>
                    <td>
                      <span className={`badge badge-${p.paymentType}`}>{p.paymentType}</span>
                      {p.paymentMode && (
                        <span className="bookings-pay-mode">
                          {p.paymentMode}
                        </span>
                      )}
                    </td>
                    <td>{renderStaffCell(p)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>{renderMainButton(p)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Dispatch Cards */}
      <div className="delivery-mobile-cards">
        {visibleParcels.length === 0 ? (
          <div className="card">
            {loading ? 'Loading parcels...' : (
              <CourierEmptyIllustration title="No matching deliveries" subtitle="Try clearing your filters." />
            )}
          </div>
        ) : (
          visibleParcels.map((p) => (
            <div key={p.parcelNo} className="card delivery-mobile-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="parcel-link-btn tabular"
                  style={{ fontSize: '12.5px' }}
                  onClick={() => onOpenReceipt(p.parcelNo)}
                >
                  {p.parcelNo}
                </button>
                <StatusBadge status={p.status} />
              </div>

              <div className="route-inline" style={{ marginTop: '5px', fontSize: '12px' }}>
                <strong>{p.shopName}</strong>
                <ArrowRight size={11} color="#F97316" />
                <span>{p.area}</span>
              </div>
              <div className="bookings-route-meta" style={{ marginTop: '3px' }}>
                {p.receiverAddr} • <strong className="tabular" style={{ color: '#172B4D' }}>₹{Number(p.amount).toFixed(2)}</strong> •{' '}
                <span className={`badge badge-${p.paymentType}`}>{p.paymentType}</span>
              </div>

              <div className="delivery-mobile-foot">
                <div style={{ flex: 1 }}>{renderStaffCell(p)}</div>
                <div>{renderMainButton(p)}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Cash or UPI Modal for TOPAY delivery */}
      {topayPromptParcel && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Collect To-Pay Payment">
          <div className="glass-card modal-box" style={{ maxWidth: '380px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '15px', color: 'var(--navy-primary)' }}>
                Collect TOPAY ({topayPromptParcel.parcelNo})
              </h2>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setTopayPromptParcel(null)}
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              How was <strong>₹{Number(topayPromptParcel.amount).toFixed(2)}</strong> collected from{' '}
              <strong>{topayPromptParcel.area}</strong>?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <SubmitTruckButton
                type="button"
                className="btn btn-primary"
                loading={busyId === topayPromptParcel.parcelNo}
                loadingLabel="Saving..."
                onClick={() => handleMarkDelivered(topayPromptParcel, 'CASH')}
              >
                Cash
              </SubmitTruckButton>
              <SubmitTruckButton
                type="button"
                className="btn btn-secondary"
                loading={busyId === topayPromptParcel.parcelNo}
                loadingLabel="Saving..."
                onClick={() => handleMarkDelivered(topayPromptParcel, 'UPI')}
              >
                UPI
              </SubmitTruckButton>
            </div>
          </div>
        </div>
      )}
      {/* Failed Reason Modal */}
      {failPromptParcel && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Mark Delivery Failed">
          <div className="glass-card modal-box" style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '15px', color: '#B91C1C' }}>
                Mark Failed — {failPromptParcel.parcelNo}
              </h2>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setFailPromptParcel(null)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleConfirmFail} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                {FAILURE_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`filter-chip ${failReason === r ? 'active' : ''}`}
                    onClick={() => setFailReason(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <input
                className="input"
                placeholder="Notes (optional)"
                value={failNotes}
                onChange={(e) => setFailNotes(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setFailPromptParcel(null)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#B91C1C', color: '#fff' }} disabled={busyId === failPromptParcel.parcelNo}>
                  Confirm Failed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
