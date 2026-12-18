import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  PackagePlus,
  RefreshCw,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDashboardReport, listParcels } from '../api/parcelApi';
import { formatBookedDateTime, formatShortDate } from '../utils/parcelReceipt';
import { CourierEmptyIllustration } from '../components/CourierIllustrations';
import FloatingDecor from '../components/FloatingDecor';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';

const STATUS_COLORS = {
  BOOKED: '#6D28D9',
  PICKED_UP: '#0284C7',
  IN_TRANSIT: '#0F766E',
  OUT: '#1D4ED8',
  FAILED: '#E11D48',
  DELIVERED: '#15803D',
  RETURNED: '#B91C1C',
};

const MODE_COLORS = ['#172B4D', '#F97316', '#2563EB', '#64748B'];

function isoOffsetDays(offsetDays = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function describeParcelEvent(parcel) {
  if (parcel.status === 'DELIVERED') {
    return {
      label: 'Parcel delivered',
      date: parcel.deliveredDate ? formatShortDate(parcel.deliveredDate) : formatBookedDateTime(parcel.bookedDate),
      detail: `${parcel.parcelNo} • ${parcel.area}${parcel.deliveryBoy ? ` by ${parcel.deliveryBoy}` : ''}`,
    };
  }
  if (parcel.status === 'OUT') {
    return {
      label: 'Out for delivery',
      date: formatBookedDateTime(parcel.bookedDate),
      detail: `${parcel.parcelNo} • ${parcel.area}${parcel.deliveryBoy ? ` with ${parcel.deliveryBoy}` : ''}`,
    };
  }
  if (parcel.status === 'RETURNED') {
    return {
      label: 'Parcel returned',
      date: formatBookedDateTime(parcel.bookedDate),
      detail: `${parcel.parcelNo} • ${parcel.shopName}`,
    };
  }
  return {
    label: 'Parcel booked',
    date: formatBookedDateTime(parcel.bookedDate),
    detail: `${parcel.parcelNo} • ${parcel.shopName} → ${parcel.area}`,
  };
}

export default function DashboardPage({ user, onNavigate, onOpenReceipt }) {
  const [rangeKey, setRangeKey] = useState('7d');
  const [customFrom, setCustomFrom] = useState(() => isoOffsetDays(-6));
  const [customTo, setCustomTo] = useState(() => isoOffsetDays(0));
  const [report, setReport] = useState(null);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const { from, to } = useMemo(() => {
    const end = isoOffsetDays(0);
    if (rangeKey === 'today') return { from: end, to: end };
    if (rangeKey === '30d') return { from: isoOffsetDays(-29), to: end };
    if (rangeKey === 'month') {
      const dt = new Date();
      const first = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`;
      return { from: first, to: end };
    }
    if (rangeKey === 'custom') {
      return { from: customFrom || end, to: customTo || end };
    }
    return { from: isoOffsetDays(-6), to: end };
  }, [rangeKey, customFrom, customTo]);

  useEffect(() => {
    let active = true;
    Promise.all([getDashboardReport(from, to), listParcels()])
      .then(([dashData, parcelRows]) => {
        if (!active) return;
        setReport(dashData);
        setParcels(parcelRows);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to, reloadTick]);

  const statusMap = useMemo(() => {
    const map = { BOOKED: 0, OUT: 0, DELIVERED: 0, RETURNED: 0 };
    (report?.statusSplit || []).forEach((s) => {
      map[s.status] = s.count;
    });
    return map;
  }, [report]);

  const totalInRange = useMemo(
    () => (report?.statusSplit || []).reduce((sum, s) => sum + Number(s.count || 0), 0),
    [report]
  );

  const deliveryRate = useMemo(() => {
    if (parcels.length === 0) return 0;
    const delivered = parcels.filter((p) => p.status === 'DELIVERED').length;
    return Math.round((delivered / parcels.length) * 100);
  }, [parcels]);

  const cashSharePct = useMemo(() => {
    const total = Number(report?.collectedTotal || 0);
    if (total <= 0) return 0;
    return Math.round((Number(report?.cashTotal || 0) / total) * 100);
  }, [report]);

  const recentParcels = useMemo(() => parcels.slice(0, 6), [parcels]);

  return (
    <div>
      {/* Executive Welcome Strip */}
      <div className="ops-hero-strip">
        <div>
          <div className="ops-live-pill">
            <span className="ops-live-dot" />
            <span>LIVE DISPATCH OPERATIONS</span>
          </div>
          <h1 className="welcome-title">
            Welcome back, {user?.fullName || user?.username || 'Operator'}
          </h1>
          <p className="welcome-sub">
            Overview of bookings, active riders, cash collections, and shop ledgers ({from} to {to}).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg-group" role="group" aria-label="Date Range">
            {[
              { key: 'today', label: 'Today' },
              { key: '7d', label: '7D' },
              { key: '30d', label: '30D' },
              { key: 'month', label: 'This Month' },
              { key: 'custom', label: 'Custom' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`seg-btn ${rangeKey === opt.key ? 'active' : ''}`}
                style={{ minWidth: '58px' }}
                onClick={() => {
                  setLoading(true);
                  setRangeKey(opt.key);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {rangeKey === 'custom' && (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="date"
                className="input"
                style={{ width: '142px', height: '34px' }}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>to</span>
              <input
                type="date"
                className="input"
                style={{ width: '142px', height: '34px' }}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setReloadTick((t) => t + 1);
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate?.('add')}
          >
            <PackagePlus size={15} />
            Book Parcel
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {(loading || !report) && !error && (
        <div className="card" style={{ marginBottom: '16px' }}>
          <TruckLoader label="Loading parcel operations dashboard..." />
        </div>
      )}

      {report && (
        <>
          {/* 14+ Reconciled Operational & Financial KPI Cards */}
          <div className="kpi-grid-5">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Bookings (Today / Range)</span>
                <span className="kpi-icon"><CalendarDays size={15} /></span>
              </div>
              <div className="kpi-value tabular">{report.totalBookingsInRange ?? report.todaysBookings}</div>
              <div className="kpi-foot tabular">Today: {report.todaysBookings} • Total Parcels: {report.totalParcels}</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Delivered</span>
                <span className="kpi-icon"><CheckCircle2 size={15} color="#15803D" /></span>
              </div>
              <div className="kpi-value tabular" style={{ color: '#15803D' }}>{report.deliveredCount}</div>
              <div>
                <div className="kpi-foot tabular">Pending: {report.pendingCount} • Failed: {report.failedCount ?? 0}</div>
                <div className="kpi-meter-track">
                  <div className="kpi-meter-fill" style={{ width: `${deliveryRate}%`, background: '#15803D' }} />
                </div>
              </div>
            </div>

            <div className="kpi-card kpi-card-highlight">
              <div className="kpi-top">
                <span className="kpi-label">Net Collection</span>
                <span className="kpi-icon orange"><Wallet size={15} /></span>
              </div>
              <div className="kpi-value tabular" style={{ color: '#EA580C' }}>
                ₹{Number(report.netCollection ?? report.collectedTotal ?? 0).toFixed(0)}
              </div>
              <div>
                <div className="kpi-foot tabular">
                  Gross ₹{Number(report.grossCollection ?? report.collectedTotal ?? 0).toFixed(0)} • Refunds -₹{Number(report.totalRefunds ?? 0).toFixed(0)}
                </div>
                <div className="kpi-meter-track">
                  <div className="kpi-meter-fill" style={{ width: `${cashSharePct}%` }} />
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Pending Payments</span>
                <span className="kpi-icon"><Clock size={15} color="#B45309" /></span>
              </div>
              <div className="kpi-value tabular" style={{ color: '#B45309' }}>
                ₹{Number(report.pendingPaymentsTotal || 0).toFixed(0)}
              </div>
              <div className="kpi-foot tabular">Shop ACCOUNT Pending: ₹{Number(report.shopPendingTotal || 0).toFixed(0)}</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Driver Cash Balance</span>
                <span className="kpi-icon"><Truck size={15} color="#172B4D" /></span>
              </div>
              <div className="kpi-value tabular">₹{Number(report.driverCashBalance ?? 0).toFixed(0)}</div>
              <div className="kpi-foot tabular">
                Cash ₹{Number(report.cashTotal || 0).toFixed(0)} − Verified ₹{Number(report.verifiedCashHandedOver || 0).toFixed(0)}
              </div>
            </div>
          </div>

          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginTop: '10px', marginBottom: '16px' }}>
            <div className="kpi-card">
              <div className="kpi-label">Total Parcels (Active DB)</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px' }}>{report.totalParcels}</div>
              <div className="kpi-foot tabular">Booked: {statusMap.BOOKED} • Out: {statusMap.OUT}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pending / Failed</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px' }}>
                {report.pendingCount} / <span style={{ color: '#B91C1C' }}>{report.failedCount ?? 0}</span>
              </div>
              <div className="kpi-foot tabular">Unresolved queue / failed</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Gross / Refunds</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px' }}>
                ₹{Number(report.grossCollection ?? report.collectedTotal ?? 0).toFixed(0)}
              </div>
              <div className="kpi-foot tabular" style={{ color: '#B91C1C' }}>
                Refunds: ₹{Number(report.totalRefunds ?? 0).toFixed(0)}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Cash Collection</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px' }}>₹{Number(report.cashTotal || 0).toFixed(0)}</div>
              <div className="kpi-foot tabular">Unverified Handover: ₹{Number(report.unverifiedCashHandedOver || 0).toFixed(0)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">UPI / Card Collection</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px' }}>
                ₹{Number(report.upiTotal || 0).toFixed(0)} / ₹{Number(report.cardTotal || 0).toFixed(0)}
              </div>
              <div className="kpi-foot tabular">Other: ₹{Number(report.otherTotal || 0).toFixed(0)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Month Revenue / Shop Due</div>
              <div className="kpi-value tabular" style={{ fontSize: '20px', color: '#15803D' }}>
                ₹{Number(report.monthlyRevenue || 0).toFixed(0)}
              </div>
              <div className="kpi-foot tabular">
                {(report.shopPending || []).length} shop(s) • ₹{Number(report.shopPendingTotal || 0).toFixed(0)}
              </div>
            </div>
          </div>

          {/* Bento Row 1: 7-Day Trend + Status Donut */}
          <div className="bento-row-top">
            <div className="card">
              <div className="chart-head-row">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Booking Volume — Last 7 Days
                </h2>
                <span className="chart-pill-meta">Daily bookings</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={215}>
                  <AreaChart data={report.last7DaysBookings} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="navyAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#172B4D" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#172B4D" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Parcels"
                      stroke="#172B4D"
                      strokeWidth={2.5}
                      fill="url(#navyAreaFill)"
                      activeDot={{ r: 5, fill: '#F97316', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="chart-head-row">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Status Breakdown
                </h2>
                <span className="chart-pill-meta">Range split</span>
              </div>
              <div className="chart-box donut-center-wrap">
                <ResponsiveContainer width="100%" height={215}>
                  <PieChart>
                    <Pie
                      data={report.statusSplit.filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="47%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {report.statusSplit
                        .filter((s) => s.count > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || '#64748B'}
                          />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center-stat">
                  <div className="donut-center-num tabular">{totalInRange}</div>
                  <div className="donut-center-lbl">Parcels</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bento Row 2: 3 Balanced Charts */}
          <div className="bento-row-mid">
            <div className="card">
              <div className="chart-head-row">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Cash vs UPI vs Card (₹)
                </h2>
                <span className="chart-pill-meta">Gross modes</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={205}>
                  <BarChart data={report.cashVsUpi} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="mode" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(val) => `₹${Number(val).toFixed(2)}`} />
                    <Bar dataKey="amount" name="Amount (₹)" radius={[6, 6, 0, 0]}>
                      {report.cashVsUpi.map((entry, idx) => (
                        <Cell key={entry.mode} fill={MODE_COLORS[idx % MODE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="chart-head-row">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Area-wise Parcels
                </h2>
                <span className="chart-pill-meta">Zones</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={205}>
                  <BarChart data={report.areaWiseParcels} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="area" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Parcels" fill="#243B5A" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="chart-head-row">
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Top 5 Shops
                </h2>
                <span className="chart-pill-meta">Volume</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={205}>
                  <BarChart
                    data={report.topShops}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10.5, fill: '#64748B' }} />
                    <YAxis
                      type="category"
                      dataKey="shopName"
                      width={108}
                      tick={{ fontSize: 10.5, fill: '#172B4D' }}
                    />
                    <Tooltip />
                    <Bar dataKey="count" name="Parcels" fill="#F97316" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Operations: Recent Shipments + Live Dispatch Timeline */}
          <div className="dashboard-bottom-grid">
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Recent Shipments
                </h2>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate?.('deliveries')}
                >
                  Open Delivery List
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Parcel</th>
                      <th>Route (Shop → Area)</th>
                      <th>Amount</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentParcels.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '24px' }}>
                          <CourierEmptyIllustration title="No shipments yet" subtitle="Booked parcels will appear here automatically." />
                        </td>
                      </tr>
                    ) : (
                      recentParcels.map((p) => (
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
                          <td>
                            <div className="route-inline">
                              <strong style={{ fontSize: '12.5px' }}>{p.shopName}</strong>
                              <ArrowRight size={12} color="#F97316" />
                              <span style={{ color: 'var(--text-secondary)' }}>{p.area}</span>
                            </div>
                          </td>
                          <td className="tabular" style={{ fontWeight: 700 }}>
                            ₹{Number(p.amount).toFixed(0)}
                          </td>
                          <td className="tabular" style={{ color: 'var(--text-secondary)' }}>
                            {formatBookedDateTime(p.bookedDate)}
                          </td>
                          <td>
                            <StatusBadge status={p.status} />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onOpenReceipt?.(p.parcelNo)}
                            >
                              <FileText size={12} />
                              Receipt
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <FloatingDecor variant="card" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Clock size={15} color="#F97316" />
                <h2 className="chart-title" style={{ margin: 0 }}>
                  Live Activity
                </h2>
              </div>

              {recentParcels.length === 0 ? (
                <div style={{ color: '#64748B', fontSize: '12.5px' }}>No activity yet.</div>
              ) : (
                <div className="timeline-list">
                  {recentParcels.map((p) => {
                    const ev = describeParcelEvent(p);
                    return (
                      <div key={p.parcelNo} className="timeline-item">
                        <span className={`timeline-dot ${p.status}`} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                            <strong style={{ fontSize: '12.5px' }}>{ev.label}</strong>
                            <span className="tabular" style={{ fontSize: '11px', color: '#94A3B8' }}>
                              {ev.date}
                            </span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                            {ev.detail}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
