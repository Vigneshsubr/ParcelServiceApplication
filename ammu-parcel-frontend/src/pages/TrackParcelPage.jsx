import { useEffect, useState } from 'react';
import { Clock, MapPin, Package, Search, User } from 'lucide-react';
import { trackParcel } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TrackingProgress from '../components/TrackingProgress';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime, formatShortDate } from '../utils/parcelReceipt';

export default function TrackParcelPage({ initialCode = '', onOpenReceipt }) {
  const [code, setCode] = useState(initialCode || 'P001');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(targetCode) {
    const clean = (targetCode || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await trackParcel(clean);
      setDetail(data);
    } catch (err) {
      setDetail(null);
      setError(err.message || 'Parcel not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const start = initialCode || 'P001';
    let active = true;
    trackParcel(start)
      .then((data) => {
        if (active) {
          setCode(start);
          setDetail(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setDetail(null);
          setError(err.message || 'Parcel not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialCode]);

  const parcel = detail?.parcel;

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Track Parcel</h1>
          <p className="page-subtitle">Live parcel status, dispatch assignment, and chronological checkpoints.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(code);
          }}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Enter Tracking ID (AMP...) or Parcel No (P001)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={15} />
            Track Now
          </button>
        </form>
      </div>

      {loading && <TruckLoader label="Searching live tracking..." />}
      {error && <div className="alert alert-error">{error}</div>}

      {parcel && (
        <>
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Tracking ID: <strong>{parcel.trackingNumber || parcel.parcelNo}</strong> • Receipt: <strong>{detail.receiptNumber}</strong>
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--navy-primary)', marginTop: '2px' }}>
                  {parcel.parcelNo} — {parcel.shopName}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <StatusBadge status={parcel.status} />
                {onOpenReceipt && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenReceipt(parcel.parcelNo)}>
                    Open Receipt
                  </button>
                )}
              </div>
            </div>

            <TrackingProgress
              status={parcel.status}
              bookedDate={formatBookedDateTime(parcel.bookedDate)}
              deliveredDate={parcel.deliveredDate ? formatShortDate(parcel.deliveredDate) : ''}
              deliveryBoy={parcel.deliveryBoy}
              area={parcel.area}
            />

            <div className="kpi-grid" style={{ marginTop: '14px' }}>
              <div className="kpi-card">
                <div className="kpi-label">Destination Area</div>
                <div style={{ fontWeight: 600, marginTop: '4px' }}><MapPin size={14} style={{ display: 'inline' }} /> {parcel.area}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{parcel.receiverAddr}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Boxes & Total</div>
                <div style={{ fontWeight: 600, marginTop: '4px' }}><Package size={14} style={{ display: 'inline' }} /> {parcel.boxCount} Box(es) • ₹{Number(parcel.amount || 0).toFixed(2)}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{parcel.paymentType} {parcel.paymentMode ? `(${parcel.paymentMode})` : ''}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Assigned Staff</div>
                <div style={{ fontWeight: 600, marginTop: '4px' }}><User size={14} style={{ display: 'inline' }} /> {parcel.deliveryBoy || 'Pending assignment'}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Booked: {formatBookedDateTime(parcel.bookedDate)}</div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '18px' }}>
            <h3 className="card-title" style={{ marginBottom: '12px' }}>Tracking Timeline (Chronological)</h3>
            {(detail.history || []).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>No status updates recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {detail.history.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: 'var(--input-bg)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <StatusBadge status={h.status} />
                        <strong style={{ fontSize: '13px' }}>{h.remarks || h.status}</strong>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                        {h.location ? `${h.location} • ` : ''}Updated by {h.updatedByName || 'System'}
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                      {formatBookedDateTime(h.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
