import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, History, Package, RefreshCw, UserCheck } from 'lucide-react';
import { assignDateToStaff, getDailyAssignment, listStaff } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

function todayIso() {
  const dt = new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DailyAssignmentPage({ onOpenReceipt }) {
  const [date, setDate] = useState(todayIso);
  const [staffList, setStaffList] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [notes, setNotes] = useState('');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    listStaff(false)
      .then((rows) => {
        const active = (rows || []).filter((s) => s.active);
        setStaffList(active);
        if (active.length > 0) {
          setSelectedStaffId((prev) => prev || String(active[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    getDailyAssignment(date)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        if (data?.activeAssignment?.staffId) {
          setSelectedStaffId(String(data.activeAssignment.staffId));
        }
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load daily assignment overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, reloadTick]);

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedStaffId) {
      setError('Select an active staff member.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await assignDateToStaff({
        date,
        staffId: Number(selectedStaffId),
        notes: notes.trim() || null,
      });
      setOverview(updated);
      setNotes('');
      setNotice(
        `Assigned all ${updated.eligibleParcelCount} eligible parcel(s) for ${date} to ${updated.activeAssignment?.staffName}.`
      );
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Daily assignment failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Daily Staff Assignment</h1>
          <p className="page-subtitle">
            One date = One active staff member = All eligible parcels for that date. Reassign anytime with full audit history.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setLoading(true);
            setReloadTick((t) => t + 1);
          }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loading && <TruckLoader label="Loading daily assignment schedule..." />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Assignment Control Card */}
        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <UserCheck size={16} color="#F97316" /> Assign Date to Delivery Staff
          </h2>

          <form onSubmit={handleAssign} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-field">
              <label className="form-label">Delivery Date *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={15} color="#64748B" />
                <input
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => {
                    if (e.target.value) {
                      setLoading(true);
                      setDate(e.target.value);
                    }
                  }}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Active Staff Member *</label>
              <select
                className="select"
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                required
              >
                <option value="">Select active staff...</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.staffCode || 'STAFF'} • {s.phone || '—'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Assignment / Reassignment Note (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Morning dispatch batch or route cover"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving || staffList.length === 0}>
              <CheckCircle2 size={15} />{' '}
              {saving
                ? 'Assigning Date...'
                : overview?.activeAssignment
                  ? `Reassign ${date} (${overview?.eligibleParcelCount ?? 0} Parcels)`
                  : `Assign ${date} (${overview?.eligibleParcelCount ?? 0} Parcels)`}
            </button>
          </form>
        </div>

        {/* Active Assignment Status Card */}
        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Package size={16} color="#172B4D" /> Status for {date}
          </h2>
          {overview?.activeAssignment ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--orange-light)', border: '1px solid #FDBA74' }}>
                <div style={{ fontSize: '11.5px', color: '#9A3412', fontWeight: 700 }}>CURRENTLY ASSIGNED STAFF</div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy-primary)', marginTop: '2px' }}>
                  {overview.activeAssignment.staffName}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Assigned Parcels: <strong>{overview.activeAssignment.assignedParcelCount}</strong> • Current Eligible: <strong>{overview.eligibleParcelCount}</strong>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  By {overview.activeAssignment.assignedByName} • {formatBookedDateTime(overview.activeAssignment.createdAt)}
                </div>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                Only <strong>{overview.activeAssignment.staffName}</strong> can view and process {date} deliveries. Selecting another staff member and clicking Reassign will switch access cleanly.
              </p>
            </div>
          ) : (
            <div style={{ padding: '16px', borderRadius: '10px', background: '#F8FAFC', border: '1px dashed var(--border)' }}>
              <div style={{ fontWeight: 700, color: 'var(--navy-primary)' }}>No staff assigned for {date} yet</div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '6px', marginBottom: 0 }}>
                Eligible parcels waiting: <strong>{overview?.eligibleParcelCount ?? 0}</strong>. Select a staff member and click Assign to allocate all eligible parcels for this date.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Eligible Parcels Preview Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Eligible Parcels for {date} ({overview?.eligibleParcelCount ?? 0})</h2>
        </div>
        <div className="table-wrap" style={{ maxHeight: '280px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Parcel No</th>
                <th>Shop / Area</th>
                <th>Amount</th>
                <th>Booked By</th>
                <th>Assigned Staff</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(overview?.eligibleParcels || []).length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '18px' }}>
                    No eligible parcels due on {date}.
                  </td>
                </tr>
              ) : (
                overview.eligibleParcels.map((p) => (
                  <tr key={p.parcelNo}>
                    <td>
                      <button type="button" className="parcel-link-btn tabular" onClick={() => onOpenReceipt?.(p.parcelNo)}>
                        {p.parcelNo}
                      </button>
                    </td>
                    <td>
                      <strong>{p.shopName}</strong> → {p.area}
                    </td>
                    <td className="tabular">₹{Number(p.amount || 0).toFixed(2)} ({p.paymentType})</td>
                    <td>{p.bookedBy || p.broughtBy || '—'}</td>
                    <td><strong>{p.assignedStaff || p.deliveryBoy || 'Unassigned'}</strong></td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assignment History Table */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <History size={16} />
          <h2 className="card-title" style={{ margin: 0 }}>Daily Assignment & Reassignment History</h2>
        </div>
        <div className="table-wrap" style={{ maxHeight: '280px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Delivery Date</th>
                <th>Staff Assigned</th>
                <th>Parcels</th>
                <th>State</th>
                <th>Assigned By</th>
                <th>Notes</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {(overview?.history || []).length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '18px' }}>
                    No daily assignment history yet.
                  </td>
                </tr>
              ) : (
                overview.history.map((h) => (
                  <tr key={h.id}>
                    <td className="tabular"><strong>{h.assignmentDate}</strong></td>
                    <td><strong>{h.staffName}</strong></td>
                    <td className="tabular">{h.assignedParcelCount}</td>
                    <td>
                      <span className={`badge ${h.active ? 'badge-DELIVERED' : 'badge-RETURNED_TO_SENDER'}`}>
                        {h.active ? 'ACTIVE' : 'SUPERSEDED'}
                      </span>
                    </td>
                    <td>{h.assignedByName || 'Admin'}</td>
                    <td style={{ fontSize: '12px' }}>{h.notes || '—'}</td>
                    <td style={{ fontSize: '11.5px' }}>{formatBookedDateTime(h.createdAt)}</td>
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
