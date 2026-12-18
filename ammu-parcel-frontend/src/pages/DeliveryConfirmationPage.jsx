import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Package,
  Phone,
  Search,
  Truck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  collectPayment,
  confirmParcelDelivery,
  getCollectionReport,
  getDailyDeliveries,
  recordDriverHandover,
  requestParcelReturn,
  verifyDriverHandover,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

function isoOffset(days = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const FAILURE_REASONS = [
  'Customer Unavailable',
  'Customer Refused',
  'Wrong Address',
  'Other',
];

const PAYMENT_METHODS = [
  { id: 'CASH', label: 'Cash' },
  { id: 'UPI', label: 'UPI' },
  { id: 'CARD', label: 'Card' },
];

export default function DeliveryConfirmationPage({ user, onOpenReceipt }) {
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const today = isoOffset(0);
  const yesterday = isoOffset(-1);

  const [selectedDate, setSelectedDate] = useState(today);
  const [dateBy, setDateBy] = useState('payment'); // 'payment' | 'delivery'
  const [viewMode, setViewMode] = useState('deliveries'); // 'deliveries' | 'report'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [dailyData, setDailyData] = useState(null);
  const [collectionReport, setCollectionReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Modal state for Parcel Delivery Confirmation / Details
  const [activeParcel, setActiveParcel] = useState(null);
  const [outcome, setOutcome] = useState('DELIVERED'); // 'DELIVERED' | 'FAILED'
  const [collectedInput, setCollectedInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [failureReason, setFailureReason] = useState('Customer Unavailable');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Additional payment for delivered partial/zero parcel
  const [extraAmount, setExtraAmount] = useState('');
  const [extraMode, setExtraMode] = useState('CASH');

  // Driver Handover state
  const [handoverAmount, setHandoverAmount] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [savingHandover, setSavingHandover] = useState(false);

  async function refreshAll(targetDate = selectedDate, targetDateBy = dateBy) {
    setLoading(true);
    try {
      const [daily, report] = await Promise.all([
        getDailyDeliveries(targetDate),
        getCollectionReport(targetDate, targetDateBy),
      ]);
      setDailyData(daily);
      setCollectionReport(report);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load daily delivery data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getDailyDeliveries(selectedDate), getCollectionReport(selectedDate, dateBy)])
      .then(([daily, report]) => {
        if (!active) return;
        setDailyData(daily);
        setCollectionReport(report);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load daily delivery data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, dateBy]);

  const filteredParcels = useMemo(() => {
    const list = dailyData?.parcels || [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (statusFilter === 'PENDING') {
        if (p.deliveryStatus === 'DELIVERED' || p.deliveryStatus === 'FAILED' || p.deliveryStatus === 'RETURNED') {
          return false;
        }
      } else if (statusFilter === 'DELIVERED' && p.deliveryStatus !== 'DELIVERED') {
        return false;
      } else if (statusFilter === 'FAILED' && p.deliveryStatus !== 'FAILED') {
        return false;
      }
      if (!q) return true;
      return (
        (p.parcelNo || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerPhone || '').toLowerCase().includes(q) ||
        (p.deliveryAddress || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q)
      );
    });
  }, [dailyData, statusFilter, search]);

  function openParcelModal(item) {
    setActiveParcel(item);
    setOutcome('DELIVERED');
    const rem = item.paymentType === 'ACCOUNT' ? 0 : Number(item.outstandingAmount || 0);
    setCollectedInput(rem > 0 ? String(rem.toFixed(2)) : '0');
    setPaymentMethod(item.paymentMethod || 'CASH');
    setFailureReason('Customer Unavailable');
    setNotes('');
    setExtraAmount(rem > 0 ? String(rem.toFixed(2)) : '');
    setExtraMode('CASH');
    setError('');
  }

  const expectedRemaining = activeParcel ? Number(activeParcel.outstandingAmount || 0) : 0;
  const parsedCollected = Math.max(0, Number(collectedInput || 0));
  const exceedsExpected = parsedCollected > expectedRemaining + 0.001;
  const previewOutstanding = Math.max(0, expectedRemaining - parsedCollected);

  function previewCollectionStatus() {
    if (!activeParcel) return 'NOT_COLLECTED';
    const total = Number(activeParcel.expectedAmount || 0);
    const totalPaid = Number(activeParcel.collectedAmount || 0) + parsedCollected;
    if (total > 0 && totalPaid >= total - 0.001) return 'FULLY_COLLECTED';
    if (totalPaid > 0) return 'PARTIALLY_COLLECTED';
    return 'NOT_COLLECTED';
  }

  async function handleConfirmSubmit(e) {
    e.preventDefault();
    if (!activeParcel) return;
    if (outcome === 'DELIVERED' && exceedsExpected) {
      setError(`Collected amount cannot exceed expected amount (₹${expectedRemaining.toFixed(2)}).`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const effectiveCollected = activeParcel.paymentType === 'ACCOUNT' ? 0 : parsedCollected;
      const payload =
        outcome === 'DELIVERED'
          ? {
              status: 'DELIVERED',
              deliveryDate: selectedDate,
              collectedAmount: effectiveCollected,
              paymentMethod: effectiveCollected > 0 ? paymentMethod : null,
              notes: notes.trim() || null,
              idempotencyKey: `DEL-${activeParcel.parcelNo}-${Date.now()}`,
            }
          : {
              status: 'FAILED',
              deliveryDate: selectedDate,
              failureReason,
              notes: notes.trim() || null,
              idempotencyKey: `FAIL-${activeParcel.parcelNo}-${Date.now()}`,
            };

      const updated = await confirmParcelDelivery(activeParcel.parcelNo, payload);
      setNotice(
        outcome === 'DELIVERED'
          ? `${updated.parcelNo} confirmed DELIVERED (${updated.collectionStatus.replace(/_/g, ' ')}).`
          : `${updated.parcelNo} marked FAILED (${failureReason}) and rescheduled to next day.`
      );
      setActiveParcel(null);
      await refreshAll(selectedDate, dateBy);
    } catch (err) {
      setError(err.message || 'Failed to save confirmation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCollectAdditional(e) {
    e.preventDefault();
    if (!activeParcel) return;
    setSubmitting(true);
    setError('');
    try {
      await collectPayment(activeParcel.parcelNo, {
        amount: Number(extraAmount),
        paymentMode: extraMode,
        notes: 'Balance collected after delivery',
        idempotencyKey: `DELCOL-${activeParcel.parcelNo}-${Date.now()}`,
      });
      setNotice(`Collected ₹${Number(extraAmount).toFixed(2)} for ${activeParcel.parcelNo}.`);
      setActiveParcel(null);
      await refreshAll(selectedDate, dateBy);
    } catch (err) {
      setError(err.message || 'Failed to collect balance.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecordHandover(e) {
    e.preventDefault();
    if (!handoverAmount || Number(handoverAmount) <= 0) {
      setError('Enter a handover amount greater than ₹0.');
      return;
    }
    setSavingHandover(true);
    setError('');
    try {
      const updatedReport = await recordDriverHandover({
        date: selectedDate,
        driverId: collectionReport?.driverId || dailyData?.driverId,
        amountHandover: Number(handoverAmount),
        notes: handoverNotes.trim() || null,
        idempotencyKey: `HND-${selectedDate}-${Date.now()}`,
      });
      setCollectionReport(updatedReport);
      setHandoverAmount('');
      setHandoverNotes('');
      setNotice('Driver cash handover recorded (awaiting Admin verification).');
    } catch (err) {
      setError(err.message || 'Failed to record handover.');
    } finally {
      setSavingHandover(false);
    }
  }

  async function handleVerifyHandover(id, status) {
    setError('');
    setNotice('');
    try {
      await verifyDriverHandover(id, { status, notes: `Marked ${status} by ${user?.fullName || 'Admin'}` });
      await refreshAll(selectedDate, dateBy);
      setNotice(`Handover marked ${status}.`);
    } catch (err) {
      setError(err.message || 'Failed to update handover status.');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="page-title">
            {selectedDate === today ? "Today's Delivery & Collection" : `Delivery History (${selectedDate})`}
          </h1>
          <p className="page-subtitle">
            Single Driver: <strong>{dailyData?.driverName || 'Ravi'}</strong> • Confirm deliveries, record Cash/UPI/Card collections, and track driver handovers.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="seg-group" style={{ width: 'auto' }}>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'deliveries' ? 'active' : ''}`}
              onClick={() => setViewMode('deliveries')}
            >
              <Truck size={14} /> Today&apos;s Delivery
            </button>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'report' ? 'active' : ''}`}
              onClick={() => setViewMode('report')}
            >
              <Wallet size={14} /> Collection Report
            </button>
          </div>
        </div>
      </div>

      {/* Date Picker & Quick History Controls */}
      <div className="card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--navy-primary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Calendar size={14} /> Delivery Date:
          </span>
          <input
            type="date"
            className="input"
            style={{ width: '160px', height: '34px' }}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
          />
          <button
            type="button"
            className={`filter-chip ${selectedDate === today ? 'active' : ''}`}
            onClick={() => setSelectedDate(today)}
          >
            Today
          </button>
          <button
            type="button"
            className={`filter-chip ${selectedDate === yesterday ? 'active' : ''}`}
            onClick={() => setSelectedDate(yesterday)}
          >
            Yesterday
          </button>
        </div>

        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <UserCheck size={14} color="#F97316" />
          Assigned Driver: <strong style={{ color: 'var(--navy-primary)' }}>{dailyData?.driverName || 'Ravi'}</strong>
        </div>
      </div>

      {dailyData?.assignmentMessage && (
        <div className="alert alert-error" role="status">
          <span>{dailyData.assignmentMessage}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-xs btn-outline" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-xs btn-outline" onClick={() => setNotice('')}>OK</button>
        </div>
      )}

      {loading && <TruckLoader label="Loading deliveries & collection totals..." />}

      {/* 6 Summary Cards */}
      {dailyData && (
        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))' }}>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Total Parcels</span><Package size={15} color="#172B4D" /></div>
            <div className="kpi-value tabular">{dailyData.totalParcels}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Delivered</span><CheckCircle2 size={15} color="#15803D" /></div>
            <div className="kpi-value tabular" style={{ color: '#15803D' }}>{dailyData.deliveredCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Pending</span><Clock size={15} color="#B45309" /></div>
            <div className="kpi-value tabular" style={{ color: '#B45309' }}>{dailyData.pendingCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Failed</span><AlertTriangle size={15} color="#B91C1C" /></div>
            <div className="kpi-value tabular" style={{ color: '#B91C1C' }}>{dailyData.failedCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Amount Collected</span><IndianRupee size={15} color="#15803D" /></div>
            <div className="kpi-value tabular">₹{Number(dailyData.totalAmountCollected || 0).toFixed(2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Outstanding Amount</span><IndianRupee size={15} color="#F97316" /></div>
            <div className="kpi-value tabular" style={{ color: '#EA580C' }}>₹{Number(dailyData.outstandingAmount || 0).toFixed(2)}</div>
          </div>
        </div>
      )}

      {viewMode === 'deliveries' && (
        <>
          {/* Filter + Search Bar */}
          <div className="card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: `All (${dailyData?.totalParcels ?? 0})` },
                { id: 'PENDING', label: `Pending (${dailyData?.pendingCount ?? 0})` },
                { id: 'DELIVERED', label: `Delivered (${dailyData?.deliveredCount ?? 0})` },
                { id: 'FAILED', label: `Failed (${dailyData?.failedCount ?? 0})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`filter-chip ${statusFilter === t.id ? 'active' : ''}`}
                  onClick={() => setStatusFilter(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 320px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input"
                style={{ paddingLeft: '32px', height: '34px' }}
                placeholder="Search Parcel ID, Customer, Phone, Address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Delivery List Table */}
          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parcel ID</th>
                    <th>Customer &amp; Phone</th>
                    <th>Delivery Address</th>
                    <th>Expected</th>
                    <th>Collected / Bal</th>
                    <th>Delivery Status</th>
                    <th>Collection Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredParcels.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '26px', color: 'var(--text-secondary)' }}>
                        No parcels scheduled or recorded for {selectedDate}.
                      </td>
                    </tr>
                  ) : (
                    filteredParcels.map((item) => (
                      <tr key={item.parcelNo}>
                        <td>
                          <strong>{item.parcelNo}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {item.trackingNumber} • {item.boxCount} Box(es)
                          </div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                            Booked By: <strong>{item.bookedBy || '—'}</strong> • Staff: <strong>{item.driverName}</strong>
                          </div>
                        </td>
                        <td>
                          <strong>{item.customerName}</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={11} /> {item.customerPhone || '—'}
                          </div>
                        </td>
                        <td style={{ maxWidth: '210px' }}>
                          <div style={{ fontWeight: 600 }}>{item.area}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{item.deliveryAddress}</div>
                          {item.failureReason && (
                            <div style={{ fontSize: '11px', color: '#B91C1C', marginTop: '2px' }}>
                              Reason: {item.failureReason}
                            </div>
                          )}
                        </td>
                        <td className="tabular"><strong>₹{Number(item.expectedAmount || 0).toFixed(2)}</strong></td>
                        <td className="tabular">
                          <div style={{ color: '#15803D', fontWeight: 600 }}>₹{Number(item.collectedAmount || 0).toFixed(2)}</div>
                          {Number(item.outstandingAmount || 0) > 0 && (
                            <div style={{ fontSize: '11px', color: '#EA580C' }}>
                              Bal: ₹{Number(item.outstandingAmount).toFixed(2)}
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={item.deliveryStatus} />
                          {item.attemptCount > 0 && (
                            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {item.attemptCount} attempt(s)
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={item.collectionStatus} />
                          {item.paymentMethod && (
                            <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                              via {item.paymentMethod}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className={`btn btn-xs ${item.deliveryStatus === 'DELIVERED' ? 'btn-outline' : 'btn-primary'}`}
                              onClick={() => openParcelModal(item)}
                            >
                              {item.deliveryStatus === 'DELIVERED' ? 'Details' : 'Confirm'}
                            </button>
                            {(item.deliveryStatus === 'FAILED' || item.deliveryStatus === 'RETURN_REJECTED') && (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={async () => {
                                  const reason = window.prompt(`Return reason for ${item.parcelNo}:`, item.failureReason || 'Customer Unavailable');
                                  if (!reason || !reason.trim()) return;
                                  try {
                                    await requestParcelReturn(item.parcelNo, { reason: reason.trim() });
                                    setNotice(`Return requested for ${item.parcelNo}. Waiting for Admin approval.`);
                                    await refreshAll(selectedDate, dateBy);
                                  } catch (err) {
                                    setError(err.message || 'Return request failed.');
                                  }
                                }}
                              >
                                Request Return
                              </button>
                            )}
                            {onOpenReceipt && (
                              <button type="button" className="btn btn-outline btn-xs" onClick={() => onOpenReceipt(item.parcelNo)}>
                                Receipt
                              </button>
                            )}
                          </div>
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

      {viewMode === 'report' && collectionReport && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          {/* Collection Breakdown Card */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
              <h2 className="card-title" style={{ margin: 0 }}>Collection Reconciliation ({collectionReport.date})</h2>
              <div className="seg-group" style={{ width: 'auto' }}>
                <button
                  type="button"
                  className={`seg-btn ${dateBy === 'payment' ? 'active' : ''}`}
                  onClick={() => setDateBy('payment')}
                >
                  By Payment Date
                </button>
                <button
                  type="button"
                  className={`seg-btn ${dateBy === 'delivery' ? 'active' : ''}`}
                  onClick={() => setDateBy('delivery')}
                >
                  By Delivery Queue
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              <div className="kpi-card">
                <div className="kpi-label">Expected Collection</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px' }}>₹{Number(collectionReport.expectedCollection || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Gross Collected</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px' }}>₹{Number(collectionReport.grossCollection ?? collectionReport.actuallyCollected ?? 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Refunds Deducted</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px', color: '#B91C1C' }}>-₹{Number(collectionReport.refundAmount || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Net Collected</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px', color: '#15803D' }}>₹{Number(collectionReport.netCollection ?? collectionReport.actuallyCollected ?? 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Outstanding Collection</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px', color: '#EA580C' }}>₹{Number(collectionReport.outstandingCollection || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Cash Collection</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px' }}>₹{Number(collectionReport.cashCollection || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">UPI Collection</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px' }}>₹{Number(collectionReport.upiCollection || 0).toFixed(2)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Card / Other</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px' }}>
                  ₹{(Number(collectionReport.cardCollection || 0) + Number(collectionReport.otherCollection || 0)).toFixed(2)}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Verified / Pending Handover</div>
                <div className="kpi-value tabular" style={{ fontSize: '17px', color: '#1D4ED8' }}>
                  ₹{Number(collectionReport.verifiedHandedOver || 0).toFixed(0)} / ₹{Number(collectionReport.unverifiedHandedOver || 0).toFixed(0)}
                </div>
              </div>
              <div className="kpi-card" style={{ borderColor: '#F97316', background: 'var(--orange-light)' }}>
                <div className="kpi-label">Driver Remaining Cash</div>
                <div className="kpi-value tabular" style={{ fontSize: '18px', color: '#B44B00' }}>₹{Number(collectionReport.driverRemainingBalance || 0).toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* Record Driver Cash Handover */}
          <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 className="card-title">Record Driver Cash Handover</h2>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0 }}>
              Driver <strong>{collectionReport.driverName}</strong> Cash Collected: ₹{Number(collectionReport.cashCollection || 0).toFixed(2)} • Remaining Balance: <strong>₹{Number(collectionReport.driverRemainingBalance || 0).toFixed(2)}</strong>
            </p>
            <form onSubmit={handleRecordHandover} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="form-field">
                <label className="form-label">Amount Handed Over to Office (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="input tabular"
                  placeholder="Enter cash handed over"
                  value={handoverAmount}
                  onChange={(e) => setHandoverAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Notes</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Evening cash settlement"
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingHandover}>
                <Wallet size={15} /> {savingHandover ? 'Recording...' : 'Record Handover'}
              </button>
            </form>

            <div className="table-wrap" style={{ maxHeight: '240px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Recorded By</th>
                    <th>Time</th>
                    {isAdmin && <th>Verify</th>}
                  </tr>
                </thead>
                <tbody>
                  {(collectionReport.handovers || []).length === 0 ? (
                    <tr><td colSpan={isAdmin ? 6 : 5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '14px' }}>No handovers recorded for {collectionReport.date}.</td></tr>
                  ) : (
                    collectionReport.handovers.map((h) => (
                      <tr key={h.id}>
                        <td><strong>{h.handoverRef}</strong></td>
                        <td className="tabular">₹{Number(h.amountHandover || 0).toFixed(2)}</td>
                        <td>
                          <span className={`badge ${h.status === 'VERIFIED' ? 'badge-DELIVERED' : h.status === 'DISPUTED' ? 'badge-RETURNED' : 'badge-BOOKED'}`}>
                            {h.status || 'UNVERIFIED'}
                          </span>
                        </td>
                        <td>{h.recordedByName}</td>
                        <td style={{ fontSize: '11.5px' }}>{formatBookedDateTime(h.handoverTimestamp)}</td>
                        {isAdmin && (
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {h.status !== 'VERIFIED' && (
                                <button type="button" className="btn btn-primary btn-xs" onClick={() => handleVerifyHandover(h.id, 'VERIFIED')}>
                                  Verify
                                </button>
                              )}
                              {h.status !== 'DISPUTED' && (
                                <button type="button" className="btn btn-outline btn-xs" onClick={() => handleVerifyHandover(h.id, 'DISPUTED')}>
                                  Dispute
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Confirmation & Attempt History Modal */}
      {activeParcel && (
        <div className="modal-backdrop" onClick={() => setActiveParcel(null)}>
          <div className="modal-card" style={{ maxWidth: '580px', width: '95vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div>
                <h3 className="card-title">{activeParcel.parcelNo} — {activeParcel.customerName}</h3>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {activeParcel.area} • {activeParcel.deliveryAddress} • Phone: {activeParcel.customerPhone || '—'}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--navy-primary)', marginTop: '2px' }}>
                  Booked By: <strong>{activeParcel.bookedBy || '—'}</strong> • Assigned Staff: <strong>{activeParcel.driverName}</strong>
                </div>
              </div>
              <button type="button" className="btn btn-xs btn-outline" onClick={() => setActiveParcel(null)}>
                <X size={14} />
              </button>
            </div>

            {/* Summary Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px', background: 'var(--input-bg)', padding: '10px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Expected</div>
                <strong className="tabular">₹{Number(activeParcel.expectedAmount || 0).toFixed(2)}</strong>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Already Paid</div>
                <strong className="tabular" style={{ color: '#15803D' }}>₹{Number(activeParcel.collectedAmount || 0).toFixed(2)}</strong>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Remaining</div>
                <strong className="tabular" style={{ color: '#EA580C' }}>₹{expectedRemaining.toFixed(2)}</strong>
              </div>
            </div>

            {/* Confirmation Form for Un-delivered parcels */}
            {activeParcel.deliveryStatus !== 'DELIVERED' ? (
              <form onSubmit={handleConfirmSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    className={`btn ${outcome === 'DELIVERED' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setOutcome('DELIVERED')}
                  >
                    <CheckCircle2 size={15} /> Delivered Successfully
                  </button>
                  <button
                    type="button"
                    className={`btn ${outcome === 'FAILED' ? 'btn-danger' : 'btn-outline'}`}
                    style={outcome === 'FAILED' ? { background: '#B91C1C', color: '#fff', borderColor: '#B91C1C' } : {}}
                    onClick={() => setOutcome('FAILED')}
                  >
                    <AlertTriangle size={15} /> Delivery Failed
                  </button>
                </div>

                {outcome === 'DELIVERED' ? (
                  activeParcel.paymentType === 'ACCOUNT' ? (
                    <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#F0F9FF', border: '1px solid #BAE6FD', fontSize: '12.5px', color: '#0369A1' }}>
                      <strong>ACCOUNT Parcel (Shop Credit):</strong> Delivery staff cannot collect ACCOUNT payments. Balance remains in <strong>Shop Pending</strong> for Admin/office settlement.
                    </div>
                  ) : (
                  <>
                    <div className="form-field">
                      <label className="form-label">Actual Collected Amount (₹) — Max ₹{expectedRemaining.toFixed(2)}</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={expectedRemaining}
                        className="input tabular"
                        style={{ fontWeight: 700, fontSize: '16px' }}
                        value={collectedInput}
                        onChange={(e) => setCollectedInput(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                        <button type="button" className="filter-chip" onClick={() => setCollectedInput(String(expectedRemaining.toFixed(2)))}>
                          Full (₹{expectedRemaining.toFixed(0)})
                        </button>
                        {expectedRemaining > 1 && (
                          <button type="button" className="filter-chip" onClick={() => setCollectedInput(String((expectedRemaining / 2).toFixed(2)))}>
                            Half (₹{(expectedRemaining / 2).toFixed(0)})
                          </button>
                        )}
                        <button type="button" className="filter-chip" onClick={() => setCollectedInput('0')}>
                          ₹0 (Zero Collection)
                        </button>
                      </div>
                      {exceedsExpected && (
                        <div style={{ color: '#B91C1C', fontSize: '12px', fontWeight: 600, marginTop: '4px' }}>
                          Collected amount cannot exceed ₹{expectedRemaining.toFixed(2)}.
                        </div>
                      )}
                    </div>

                    {parsedCollected > 0 && (
                      <div className="form-field">
                        <label className="form-label">Payment Method *</label>
                        <div className="seg-group">
                          {PAYMENT_METHODS.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              className={`seg-btn ${paymentMethod === m.id ? 'active' : ''}`}
                              onClick={() => setPaymentMethod(m.id)}
                            >
                              <CreditCard size={13} /> {m.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid var(--border)' }}>
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Auto Outstanding: </span>
                        <strong className="tabular">₹{previewOutstanding.toFixed(2)}</strong>
                      </div>
                      <StatusBadge status={previewCollectionStatus()} />
                    </div>
                  </>
                  )
                ) : (
                  <div className="form-field">
                    <label className="form-label">Failure Reason *</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      {FAILURE_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          className={`filter-chip ${failureReason === reason ? 'active' : ''}`}
                          onClick={() => setFailureReason(reason)}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="form-field">
                  <label className="form-label">Remarks (Optional)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Optional delivery note..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setActiveParcel(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting || (outcome === 'DELIVERED' && exceedsExpected)}>
                    {submitting ? 'Saving...' : outcome === 'DELIVERED' ? 'Confirm Delivery' : 'Log Failed Attempt'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <StatusBadge status={activeParcel.deliveryStatus} />
                  <StatusBadge status={activeParcel.collectionStatus} />
                </div>

                {expectedRemaining > 0 && (
                  <form onSubmit={handleCollectAdditional} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', background: 'var(--orange-light)', padding: '10px', borderRadius: '10px' }}>
                    <strong style={{ fontSize: '12.5px', width: '100%' }}>Collect Outstanding Balance (₹{expectedRemaining.toFixed(2)}):</strong>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max={expectedRemaining}
                      className="input"
                      style={{ width: '120px' }}
                      value={extraAmount}
                      onChange={(e) => setExtraAmount(e.target.value)}
                      required
                    />
                    <select className="input" style={{ width: '110px' }} value={extraMode} onChange={(e) => setExtraMode(e.target.value)}>
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card</option>
                    </select>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                      {submitting ? 'Saving...' : 'Collect'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Preserved Attempt History */}
            <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--navy-primary)' }}>
                Delivery Attempt History ({(activeParcel.attempts || []).length})
              </h4>
              {(activeParcel.attempts || []).length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No previous attempts recorded.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {activeParcel.attempts.map((a) => (
                    <div key={a.id} style={{ fontSize: '12px', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <strong>{a.deliveryStatus}</strong> • {a.failureReason || a.notes || 'Attempt'} • Driver: {a.driverName}
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Collected: ₹{Number(a.collectedAmount || 0).toFixed(2)} {a.paymentMethod ? `(${a.paymentMethod})` : ''} • Bal: ₹{Number(a.outstandingAmount || 0).toFixed(2)}
                        </div>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {formatBookedDateTime(a.deliveryTimestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
