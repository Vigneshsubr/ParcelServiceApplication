import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  approveParcelReturn,
  listFailedAndReturns,
  rejectParcelReturn,
  requestParcelReturn,
  rescheduleParcel,
  updateReturnProgress,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const FILTER_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'FAILED', label: 'Failed' },
  { id: 'BOOKED', label: 'Rescheduled' },
  { id: 'RETURN_REQUESTED', label: 'Return Requested' },
  { id: 'RETURN_APPROVED', label: 'Return Approved' },
  { id: 'RETURN_IN_TRANSIT', label: 'In Transit' },
  { id: 'RETURN_REJECTED', label: 'Rejected' },
  { id: 'RETURNED_TO_SENDER', label: 'Returned to Sender' },
];

function tomorrowIso() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  return dt.toISOString().slice(0, 10);
}

export default function FailedReturnsPage({ user, onOpenReceipt }) {
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  // Modal state for action inputs
  const [modal, setModal] = useState(null); // { type: 'request' | 'reject' | 'reschedule' | 'approve', item }
  const [reasonInput, setReasonInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState(tomorrowIso);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    listFailedAndReturns(statusFilter === 'ALL' ? '' : statusFilter)
      .then((rows) => {
        if (!active) return;
        setItems(rows || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load failed/return parcels.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, reloadTick]);

  const counts = useMemo(() => {
    const c = {
      ALL: items.length,
      FAILED: 0,
      BOOKED: 0,
      RETURN_REQUESTED: 0,
      RETURN_APPROVED: 0,
      RETURN_IN_TRANSIT: 0,
      RETURN_REJECTED: 0,
      RETURNED_TO_SENDER: 0,
    };
    items.forEach(({ parcel }) => {
      if (c[parcel.status] !== undefined) c[parcel.status] += 1;
    });
    return c;
  }, [items]);

  async function handleModalSubmit(e) {
    e.preventDefault();
    if (!modal?.item) return;
    const pNo = modal.item.parcel.parcelNo;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (modal.type === 'request') {
        await requestParcelReturn(pNo, { reason: reasonInput.trim(), notes: notesInput.trim() || null });
        setNotice(`Return requested for ${pNo}. Waiting for Admin approval.`);
      } else if (modal.type === 'approve') {
        await approveParcelReturn(pNo, { notes: notesInput.trim() || null });
        setNotice(`Approved return for ${pNo}. Sent to Staff return queue (no automatic refund).`);
      } else if (modal.type === 'reject') {
        await rejectParcelReturn(pNo, { reason: reasonInput.trim(), notes: notesInput.trim() || null });
        setNotice(`Rejected return for ${pNo}. Reason saved for Staff visibility.`);
      } else if (modal.type === 'reschedule') {
        await rescheduleParcel(pNo, { rescheduleDate, remarks: notesInput.trim() || null });
        setNotice(`Rescheduled ${pNo} for delivery on ${rescheduleDate}.`);
      }
      setModal(null);
      setReasonInput('');
      setNotesInput('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleProgress(parcelNo, nextStatus) {
    setError('');
    setNotice('');
    try {
      await updateReturnProgress(parcelNo, { status: nextStatus });
      setNotice(`${parcelNo} updated to ${nextStatus.replace(/_/g, ' ')}.`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Return update failed.');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 className="page-title">Failed Deliveries & Return Workflow</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Review failed deliveries, reschedule attempts, or approve/reject staff return requests (no automatic refunds).'
              : 'Request returns after delivery failure, check Admin decisions, and complete approved Return-to-Sender deliveries.'}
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

      {/* Status Tabs */}
      <div className="card" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`filter-chip ${statusFilter === t.id ? 'active' : ''}`}
              onClick={() => {
                setLoading(true);
                setStatusFilter(t.id);
              }}
            >
              {t.label}
              {statusFilter === 'ALL' && counts[t.id] > 0 ? ` (${counts[t.id]})` : ''}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loading && <TruckLoader label="Loading failed & return parcels..." />}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Parcel & Route</th>
                <th>Booked By / Assigned Staff</th>
                <th>Failure & Return Details</th>
                <th>Latest Decision / Rejection Reason</th>
                <th>Status</th>
                <th>Next Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                    No failed or return-workflow parcels match this view.
                  </td>
                </tr>
              ) : (
                items.map(({ parcel, returnHistory }) => {
                  const latestReq = (returnHistory || [])[0];
                  return (
                    <tr key={parcel.parcelNo}>
                      <td>
                        <button type="button" className="parcel-link-btn tabular" onClick={() => onOpenReceipt?.(parcel.parcelNo)}>
                          {parcel.parcelNo}
                        </button>
                        <div style={{ fontSize: '12px', fontWeight: 600 }}>
                          {parcel.shopName} → {parcel.area}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          ₹{Number(parcel.amount || 0).toFixed(2)} ({parcel.paymentType})
                        </div>
                      </td>
                      <td style={{ fontSize: '12px' }}>
                        <div>Booked By: <strong>{parcel.bookedBy || parcel.broughtBy || '—'}</strong></div>
                        <div>Assigned: <strong>{parcel.assignedStaff || parcel.deliveryBoy || 'Unassigned'}</strong></div>
                      </td>
                      <td style={{ fontSize: '12px', maxWidth: '240px' }}>
                        {parcel.failureReason && (
                          <div style={{ color: '#B91C1C', fontWeight: 600 }}>
                            <AlertTriangle size={12} style={{ display: 'inline' }} /> Fail: {parcel.failureReason}
                          </div>
                        )}
                        {parcel.returnReason && (
                          <div style={{ color: 'var(--navy-primary)', marginTop: '2px' }}>
                            Return Reason: {parcel.returnReason}
                            {parcel.returnRequestedBy ? ` (by ${parcel.returnRequestedBy})` : ''}
                          </div>
                        )}
                        {parcel.rescheduleCount > 0 && (
                          <div style={{ color: '#1D4ED8', fontSize: '11px', marginTop: '2px' }}>
                            Rescheduled {parcel.rescheduleCount}x • Target: {parcel.scheduledDeliveryDate}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '12px', maxWidth: '220px' }}>
                        {parcel.status === 'RETURN_REJECTED' || parcel.returnRejectionReason ? (
                          <div style={{ color: '#B91C1C', fontWeight: 600, background: '#FEE2E2', padding: '4px 8px', borderRadius: '6px' }}>
                            Rejected ({parcel.returnReviewedBy || 'Admin'}): {parcel.returnRejectionReason || latestReq?.rejectionReason}
                          </div>
                        ) : latestReq ? (
                          <div>
                            <strong>{latestReq.status.replace(/_/g, ' ')}</strong>
                            {latestReq.reviewedByName ? ` • By ${latestReq.reviewedByName}` : ''}
                            {latestReq.reviewNotes ? <div style={{ color: 'var(--text-secondary)' }}>{latestReq.reviewNotes}</div> : null}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>—</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={parcel.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {(parcel.status === 'FAILED' || parcel.status === 'RETURN_REJECTED') && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => {
                                  setReasonInput(parcel.failureReason || '');
                                  setNotesInput('');
                                  setModal({ type: 'request', item: { parcel, returnHistory } });
                                }}
                              >
                                <RotateCcw size={12} /> Request Return
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-xs"
                                  onClick={() => {
                                    setRescheduleDate(tomorrowIso());
                                    setNotesInput('');
                                    setModal({ type: 'reschedule', item: { parcel, returnHistory } });
                                  }}
                                >
                                  <Calendar size={12} /> Reschedule
                                </button>
                              )}
                              {isAdmin && parcel.status === 'FAILED' && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-xs"
                                  onClick={() => {
                                    setNotesInput('');
                                    setModal({ type: 'approve', item: { parcel, returnHistory } });
                                  }}
                                >
                                  <CheckCircle2 size={12} /> Approve Return
                                </button>
                              )}
                            </>
                          )}

                          {isAdmin && parcel.status === 'RETURN_REQUESTED' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-xs"
                                onClick={() => {
                                  setNotesInput('');
                                  setModal({ type: 'approve', item: { parcel, returnHistory } });
                                }}
                              >
                                <CheckCircle2 size={12} /> Approve
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs"
                                style={{ background: '#B91C1C', color: '#fff' }}
                                onClick={() => {
                                  setReasonInput('');
                                  setNotesInput('');
                                  setModal({ type: 'reject', item: { parcel, returnHistory } });
                                }}
                              >
                                <XCircle size={12} /> Reject
                              </button>
                            </>
                          )}

                          {parcel.status === 'RETURN_APPROVED' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => handleProgress(parcel.parcelNo, 'RETURN_IN_TRANSIT')}
                            >
                              <Truck size={12} /> Start Return Transit
                            </button>
                          )}

                          {parcel.status === 'RETURN_IN_TRANSIT' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-xs"
                              onClick={() => handleProgress(parcel.parcelNo, 'RETURNED_TO_SENDER')}
                            >
                              <CheckCircle2 size={12} /> Returned to Sender
                            </button>
                          )}

                          {(parcel.status === 'RETURNED_TO_SENDER' || parcel.status === 'BOOKED') && (
                            <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                              {parcel.status === 'RETURNED_TO_SENDER' ? `Done (${formatBookedDateTime(parcel.updatedAt)})` : 'Back in delivery queue'}
                            </span>
                          )}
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

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: '10px' }}>
              {modal.type === 'request' && `Request Return — ${modal.item.parcel.parcelNo}`}
              {modal.type === 'approve' && `Approve Return — ${modal.item.parcel.parcelNo}`}
              {modal.type === 'reject' && `Reject Return — ${modal.item.parcel.parcelNo}`}
              {modal.type === 'reschedule' && `Reschedule Delivery — ${modal.item.parcel.parcelNo}`}
            </h3>

            <form onSubmit={handleModalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(modal.type === 'request' || modal.type === 'reject') && (
                <div className="form-field">
                  <label className="form-label">
                    {modal.type === 'reject' ? 'Rejection Reason * (visible to staff)' : 'Return Reason *'}
                  </label>
                  <input
                    className="input"
                    placeholder={modal.type === 'reject' ? 'Why is the return rejected?' : 'Why is the parcel being returned?'}
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    required
                  />
                </div>
              )}

              {modal.type === 'reschedule' && (
                <div className="form-field">
                  <label className="form-label">New Delivery Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-field">
                <label className="form-label">Notes (Optional)</label>
                <input
                  className="input"
                  placeholder="Optional remarks..."
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                />
              </div>

              {modal.type === 'approve' && (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: '#F8FAFC', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  Approving moves this parcel to <strong>RETURN APPROVED</strong> in the Staff Return list. No automatic refund is created.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
