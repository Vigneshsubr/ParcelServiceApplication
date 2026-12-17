import { useEffect, useMemo, useState } from 'react';
import { FileText, Search } from 'lucide-react';
import { listParcels } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function MyParcelsPage({ onOpenReceipt, onTrackCode, onNavigate }) {
  const [parcels, setParcels] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listParcels()
      .then((rows) => {
        if (active) setParcels(rows || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load parcels.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = parcels.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (paymentFilter && p.paymentType !== paymentFilter) return false;
      if (q) {
        const hit =
          (p.parcelNo || '').toLowerCase().includes(q) ||
          (p.trackingNumber || '').toLowerCase().includes(q) ||
          (p.area || '').toLowerCase().includes(q) ||
          (p.shopName || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const da = new Date(a.bookedDate || 0).getTime();
      const db = new Date(b.bookedDate || 0).getTime();
      return sortDesc ? db - da : da - db;
    });
  }, [parcels, search, statusFilter, paymentFilter, sortDesc]);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">Showing parcels booked for or sent by your account.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '14px 16px' }}>
        <div className="filter-bar" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: '32px' }}
              placeholder="Search parcel no, tracking ID, or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input" style={{ width: '160px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="PICKED_UP">Picked Up</option>
            <option value="IN_TRANSIT">In Transit</option>
            <option value="OUT">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="RETURNED">Returned</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select className="input" style={{ width: '150px' }} value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
            <option value="">All Payments</option>
            <option value="PAID">Paid</option>
            <option value="TOPAY">To Pay</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="ACCOUNT">Account</option>
          </select>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSortDesc((s) => !s)}>
            Date: {sortDesc ? 'Newest First' : 'Oldest First'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <TruckLoader label="Loading your parcels..." />}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Parcel / Tracking</th>
                <th>Destination</th>
                <th>Boxes</th>
                <th>Amount / Payment</th>
                <th>Status</th>
                <th>Booked Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                    No parcels match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.parcelNo}>
                    <td>
                      <strong>{p.parcelNo}</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{p.trackingNumber}</div>
                    </td>
                    <td>
                      <strong>{p.area}</strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{p.deliveryShop || p.receiverAddr}</div>
                    </td>
                    <td className="tabular">{p.boxCount}</td>
                    <td className="tabular">
                      <strong>₹{Number(p.amount || 0).toFixed(2)}</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {p.paymentType} {Number(p.balanceAmount || 0) > 0 ? `(Bal ₹${Number(p.balanceAmount).toFixed(0)})` : ''}
                      </div>
                    </td>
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
                      <button type="button" className="btn btn-primary btn-xs" onClick={() => onOpenReceipt(p.parcelNo)}>
                        <FileText size={12} /> Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
