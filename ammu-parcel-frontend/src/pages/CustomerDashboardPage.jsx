import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, IndianRupee, Package, Search } from 'lucide-react';
import { getRoleSummary } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function CustomerDashboardPage({ user, onNavigate, onOpenReceipt, onTrackCode }) {
  const [summary, setSummary] = useState(null);
  const [trackCode, setTrackCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getRoleSummary()
      .then((data) => {
        if (active) setSummary(data);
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
  }, []);

  function handleQuickTrack(e) {
    e.preventDefault();
    if (!trackCode.trim()) return;
    if (onTrackCode) {
      onTrackCode(trackCode.trim());
    }
    onNavigate('track');
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Welcome back, {user?.fullName || 'Customer'}</h1>
          <p className="page-subtitle">Track shipments, view your parcels, and download receipts.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('add')}>
          Book New Parcel
        </button>
      </div>

      <div className="card" style={{ padding: '14px 16px' }}>
        <form onSubmit={handleQuickTrack} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Enter Parcel No (P001) or Tracking ID (AMP...)"
            value={trackCode}
            onChange={(e) => setTrackCode(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <Search size={15} />
            Track Parcel
          </button>
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <TruckLoader label="Loading your parcels..." />}

      {summary && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Active Parcels</span>
                <span className="kpi-icon"><Package size={16} /></span>
              </div>
              <div className="kpi-value tabular">{summary.activeCount ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Delivered</span>
                <span className="kpi-icon"><CheckCircle2 size={16} /></span>
              </div>
              <div className="kpi-value tabular">{summary.deliveredCount ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Pending Payments</span>
                <span className="kpi-icon"><IndianRupee size={16} /></span>
              </div>
              <div className="kpi-value tabular">₹{Number(summary.pendingPaymentAmount || 0).toFixed(2)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Booked Today</span>
                <span className="kpi-icon"><Clock size={16} /></span>
              </div>
              <div className="kpi-value tabular">{summary.todaysBookings ?? 0}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="card-title">Recent Parcels</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('my-parcels')}>
                View All <ArrowRight size={14} />
              </button>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parcel / Tracking</th>
                    <th>Area</th>
                    <th>Boxes</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Booked</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary.recentParcels || []).length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                        No parcels found for your account yet.
                      </td>
                    </tr>
                  ) : (
                    summary.recentParcels.map((p) => (
                      <tr key={p.parcelNo}>
                        <td>
                          <strong>{p.parcelNo}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{p.trackingNumber}</div>
                        </td>
                        <td>{p.area}</td>
                        <td className="tabular">{p.boxCount}</td>
                        <td className="tabular">₹{Number(p.amount || 0).toFixed(2)}</td>
                        <td><StatusBadge status={p.status} /></td>
                        <td style={{ fontSize: '12px' }}>{formatBookedDateTime(p.bookedDate)}</td>
                        <td style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => {
                              if (onTrackCode) onTrackCode(p.trackingNumber || p.parcelNo);
                              onNavigate('track');
                            }}
                          >
                            Track
                          </button>
                          <button type="button" className="btn btn-outline btn-xs" onClick={() => onOpenReceipt(p.parcelNo)}>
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
        </>
      )}
    </div>
  );
}
