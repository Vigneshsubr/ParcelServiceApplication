import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  Clock,
  Download,
  Filter,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  Store,
  X,
} from 'lucide-react';
import { downloadReportCsv, getDailyReport } from '../api/parcelApi';
import { CourierEmptyIllustration } from '../components/CourierIllustrations';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

function offsetIsoDate(offsetDays = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const UNDELIVERED_STATUSES = ['ALL', 'BOOKED', 'OUT', 'RETURNED'];
const PAYMENT_FILTERS = ['ALL', 'PAID', 'TOPAY', 'ACCOUNT'];

export default function DailyReportPage({ user, onOpenReceipt }) {
  const today = offsetIsoDate(0);
  const yesterday = offsetIsoDate(-1);

  const [date, setDate] = useState(today);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    getDailyReport(date)
      .then((data) => {
        if (!active) return;
        setReport(data);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load daily report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, reloadTick]);

  const areaOptions = useMemo(() => {
    const rows = report?.undelivered || [];
    const set = new Set(rows.map((p) => (p.area || '').trim()).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [report]);

  const filteredStaff = useMemo(() => {
    const rows = report?.cashByStaff || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => (r.deliveryBoy || '').toLowerCase().includes(q));
  }, [report, search]);

  const filteredPending = useMemo(() => {
    const rows = report?.shopPending || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => (r.shopName || '').toLowerCase().includes(q));
  }, [report, search]);

  const filteredUndelivered = useMemo(() => {
    const rows = report?.undelivered || [];
    const q = search.trim().toLowerCase();
    return rows.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL' && p.paymentType !== paymentFilter) return false;
      if (areaFilter !== 'ALL' && (p.area || '').trim() !== areaFilter) return false;
      if (!q) return true;
      return (
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.deliveryBoy || '').toLowerCase().includes(q)
      );
    });
  }, [report, search, statusFilter, paymentFilter, areaFilter]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'ALL' ||
    paymentFilter !== 'ALL' ||
    areaFilter !== 'ALL';

  return (
    <div className="bookings-compact-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Report</h1>
          <p className="page-subtitle">
            Staff cash collected, UPI total, pending shop accounts, and undelivered parcels.
          </p>
        </div>
      </div>

      {/* Tasty Compact Filter Bar */}
      <div className="card bookings-filter-card">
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

            <label className="bookings-date-pill" aria-label="Daily Report Date">
              <Calendar size={13} />
              <input
                type="date"
                className="bookings-date-input"
                aria-label="Daily Report Date"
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
                placeholder="Search staff, shop, parcel, area..."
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
            {user?.role === 'ADMIN' && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'delivery', label: 'Delivery CSV' },
                  { id: 'collection', label: 'Collection CSV' },
                  { id: 'handover', label: 'Handover CSV' },
                  { id: 'shop-pending', label: 'Shop Due CSV' },
                  { id: 'refunds', label: 'Refunds CSV' },
                  { id: 'staff', label: 'Staff Perf CSV' },
                ].map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => downloadReportCsv(date, date, exp.id)}
                  >
                    <Download size={12} />
                    {exp.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bookings-filter-bottom">
          <div className="bookings-chip-group" role="group" aria-label="Filter undelivered by status">
            <span className="bookings-filter-label">
              <Filter size={12} />
              Undelivered
            </span>
            {UNDELIVERED_STATUSES.map((st) => (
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
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setPaymentFilter('ALL');
                  setAreaFilter('ALL');
                }}
              >
                <RotateCcw size={11} />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {(loading || !report) && !error && (
        <div className="card" style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <TruckLoader compact label="Loading daily report..." />
        </div>
      )}

      {report && (
        <>
          {/* Compact 4-Stat Strip */}
          <div className="bookings-mini-stats report-stats-4">
            <div className="mini-stat-card">
              <span className="mini-stat-icon green" aria-hidden="true">
                <Banknote size={14} />
              </span>
              <div>
                <div className="mini-stat-label">Staff Cash ({report.date})</div>
                <div className="mini-stat-val tabular green">
                  ₹{Number(report.cashTotal).toFixed(2)}
                  <span className="mini-stat-sub">
                    {report.cashByStaff.length} staff
                  </span>
                </div>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-stat-icon slate" aria-hidden="true">
                <Smartphone size={14} />
              </span>
              <div>
                <div className="mini-stat-label">UPI Collected</div>
                <div className="mini-stat-val tabular">
                  ₹{Number(report.upiTotal).toFixed(2)}
                  <span className="mini-stat-sub">
                    Del {report.deliveredCount} • Bkd {report.bookedCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-stat-icon violet" aria-hidden="true">
                <Store size={14} />
              </span>
              <div>
                <div className="mini-stat-label">Shop Pending</div>
                <div className="mini-stat-val tabular violet">
                  ₹{Number(report.shopPendingTotal).toFixed(2)}
                  <span className="mini-stat-sub">
                    {report.shopPending.length} shop{report.shopPending.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mini-stat-card highlight">
              <span className="mini-stat-icon orange" aria-hidden="true">
                <Clock size={14} />
              </span>
              <div>
                <div className="mini-stat-label">Undelivered</div>
                <div className="mini-stat-val tabular orange">
                  {report.undeliveredCount}
                  <span className="mini-stat-sub">Booked / Out / Ret</span>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Scrollable Staff Cash & Shop Pending Tables */}
          <div className="two-col" style={{ marginBottom: '12px' }}>
            <div className="card bookings-table-card">
              <div className="report-card-head">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Staff Cash ({report.date})
                </h2>
                <span className="report-head-pill tabular">{filteredStaff.length}</span>
              </div>
              <div className="table-wrap report-mini-table-wrap">
                <table className="data-table bookings-table">
                  <thead>
                    <tr>
                      <th>Staff Name</th>
                      <th>Parcels</th>
                      <th>Cash Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ color: '#64748b', textAlign: 'center', padding: '16px' }}>
                          No cash collected on {report.date}.
                        </td>
                      </tr>
                    ) : (
                      filteredStaff.map((row) => (
                        <tr key={row.deliveryBoy}>
                          <td style={{ fontWeight: 600 }}>{row.deliveryBoy}</td>
                          <td className="tabular">{row.parcelCount}</td>
                          <td className="tabular" style={{ fontWeight: 700, color: '#059669' }}>
                            ₹{Number(row.cashAmount).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card bookings-table-card">
              <div className="report-card-head">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Shop Pending (ACCOUNT)
                </h2>
                <span className="report-head-pill tabular">{filteredPending.length}</span>
              </div>
              <div className="table-wrap report-mini-table-wrap">
                <table className="data-table bookings-table">
                  <thead>
                    <tr>
                      <th>Shop Name</th>
                      <th>Parcels</th>
                      <th>Pending Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPending.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ color: '#64748b', textAlign: 'center', padding: '16px' }}>
                          No pending shop account dues.
                        </td>
                      </tr>
                    ) : (
                      filteredPending.map((row) => (
                        <tr key={row.shopName}>
                          <td style={{ fontWeight: 600 }}>{row.shopName}</td>
                          <td className="tabular">{row.parcelCount}</td>
                          <td className="tabular" style={{ fontWeight: 700, color: '#6D28D9' }}>
                            ₹{Number(row.pendingAmount).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Scrollable Undelivered Parcels Table */}
          <div className="card bookings-table-card">
            <div className="report-card-head">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                <Package size={14} color="#F97316" />
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Undelivered Parcels ({filteredUndelivered.length})
                </h2>
              </div>
              <span className="report-head-sub">Scroll inside table</span>
            </div>
            <div className="table-wrap bookings-table-scroll">
              <table className="data-table bookings-table">
                <thead>
                  <tr>
                    <th>Parcel No</th>
                    <th>Booked Date</th>
                    <th>Shop</th>
                    <th>Area</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Staff</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUndelivered.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '20px' }}>
                        <CourierEmptyIllustration
                          title={hasActiveFilters ? 'No matching undelivered parcels' : 'All parcels delivered'}
                          subtitle={
                            hasActiveFilters
                              ? 'Try clearing your status, payment, or area filter.'
                              : 'There are zero pending or undelivered parcels right now.'
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredUndelivered.map((p) => (
                      <tr key={p.parcelNo}>
                        <td>
                          <button
                            type="button"
                            className="parcel-link-btn tabular"
                            onClick={() => onOpenReceipt?.(p.parcelNo)}
                          >
                            {p.parcelNo}
                          </button>
                        </td>
                        <td className="tabular">{formatBookedDateTime(p.bookedDate)}</td>
                        <td style={{ fontWeight: 600 }}>{p.shopName}</td>
                        <td>{p.area}</td>
                        <td className="tabular" style={{ fontWeight: 700 }}>
                          ₹{Number(p.amount).toFixed(2)}
                        </td>
                        <td>
                          <span className={`badge badge-${p.paymentType}`}>{p.paymentType}</span>
                        </td>
                        <td>{p.deliveryBoy || '—'}</td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
