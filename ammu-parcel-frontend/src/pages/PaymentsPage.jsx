import { useEffect, useMemo, useState } from 'react';
import { Download, IndianRupee, Plus, RotateCcw } from 'lucide-react';
import {
  collectPayment,
  downloadReportCsv,
  listParcels,
  listPayments,
  listRefunds,
  refundPayment,
} from '../api/parcelApi';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectForm, setCollectForm] = useState({ amount: '', paymentMode: 'CASH', notes: '' });
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [txs, allParcels, refundRows] = await Promise.all([
        listPayments({ from, to, mode, search }),
        listParcels(),
        listRefunds(from, to),
      ]);
      setPayments(txs || []);
      setParcels(allParcels || []);
      setRefunds(refundRows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([listPayments({ from, to, mode }), listParcels(), listRefunds(from, to)])
      .then(([txs, allParcels, refundRows]) => {
        if (!active) return;
        setPayments(txs || []);
        setParcels(allParcels || []);
        setRefunds(refundRows || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load payments.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to, mode]);

  const pendingParcels = useMemo(
    () =>
      parcels.filter(
        (p) => p.status !== 'CANCELLED' && p.paymentType !== 'REFUNDED' && Number(p.balanceAmount || 0) > 0
      ),
    [parcels]
  );

  const grossCollected = useMemo(
    () =>
      payments
        .filter((t) => ['SUCCESS', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(t.paymentStatus))
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [payments]
  );
  const totalRefunded = useMemo(
    () => refunds.reduce((s, r) => s + Number(r.refundAmount || 0), 0),
    [refunds]
  );
  const netCollected = useMemo(() => grossCollected - totalRefunded, [grossCollected, totalRefunded]);
  const totalPending = useMemo(
    () => pendingParcels.reduce((s, p) => s + Number(p.balanceAmount || 0), 0),
    [pendingParcels]
  );

  async function handleCollectSubmit(e) {
    e.preventDefault();
    if (!collectTarget) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const idemKey = `WEB-COL-${collectTarget.parcelNo}-${Date.now()}`;
      await collectPayment(collectTarget.parcelNo, {
        amount: Number(collectForm.amount),
        paymentMode: collectForm.paymentMode,
        notes: collectForm.notes,
        idempotencyKey: idemKey,
      });
      setNotice(`Recorded ₹${Number(collectForm.amount).toFixed(2)} for ${collectTarget.parcelNo}.`);
      setCollectTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Collection failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefundSubmit(e) {
    e.preventDefault();
    if (!refundTarget) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await refundPayment(refundTarget.id, {
        refundAmount: Number(refundForm.amount),
        reason: refundForm.reason.trim() || 'Admin refund',
        idempotencyKey: `WEB-RFD-${refundTarget.id}-${Date.now()}`,
      });
      setNotice(`Refunded ₹${Number(refundForm.amount).toFixed(2)} on ${refundTarget.paymentRef}.`);
      setRefundTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Refund failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Payments & Outstanding Balances</h1>
          <p className="page-subtitle">Track collected transactions, collect pending/partial payments, and export Excel CSV reports.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => downloadReportCsv(from, to, 'refunds')}>
            <Download size={15} /> Refunds CSV
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => downloadReportCsv(from, to, 'collection')}>
            <Download size={15} /> Collections CSV
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Gross Collection</div>
          <div className="kpi-value tabular">₹{grossCollected.toFixed(2)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Refunds</div>
          <div className="kpi-value tabular" style={{ color: '#B91C1C' }}>₹{totalRefunded.toFixed(2)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Net Collection</div>
          <div className="kpi-value tabular" style={{ color: '#15803D' }}>₹{netCollected.toFixed(2)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Outstanding Balance ({pendingParcels.length})</div>
          <div className="kpi-value tabular" style={{ color: '#EA580C' }}>₹{totalPending.toFixed(2)}</div>
        </div>
      </div>

      <div className="card" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" className="input" style={{ width: '160px' }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" className="input" style={{ width: '160px' }} value={to} onChange={(e) => setTo(e.target.value)} />
          <select className="input" style={{ width: '160px' }} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">All Modes</option>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="OTHER">Other</option>
          </select>
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: '180px' }}
            placeholder="Search parcel no, ref, or staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="btn btn-primary btn-sm" onClick={load}>Filter</button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loading && <TruckLoader label="Loading payments ledger..." />}

      <div className="card">
        <div className="card-header"><h2 className="card-title">Pending / Partial Payments</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Parcel</th>
                <th>Shop</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance Due</th>
                <th>Type</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingParcels.slice(0, 25).map((p) => (
                <tr key={p.parcelNo}>
                  <td><strong>{p.parcelNo}</strong></td>
                  <td>{p.shopName}</td>
                  <td className="tabular">₹{Number(p.amount || 0).toFixed(2)}</td>
                  <td className="tabular">₹{Number(p.paidAmount || 0).toFixed(2)}</td>
                  <td className="tabular"><strong style={{ color: 'var(--orange-hover)' }}>₹{Number(p.balanceAmount || 0).toFixed(2)}</strong></td>
                  <td><span className={`badge badge-${p.paymentType}`}>{p.paymentType}</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={() => {
                        setCollectTarget(p);
                        setCollectForm({
                          amount: String(p.balanceAmount || p.amount),
                          paymentMode: 'CASH',
                          notes: 'Counter settlement',
                        });
                      }}
                    >
                      <Plus size={12} /> Collect Payment
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Payment Transactions Ledger</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Parcel</th>
                <th>Amount</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Collected By</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((t) => {
                const refundedAmt = Number(t.refundedAmount || 0);
                const netAmt = Number(t.netAmount ?? (Number(t.amount || 0) - refundedAmt));
                const refundable = Math.max(0, Number(t.amount || 0) - refundedAmt);
                return (
                  <tr key={t.id}>
                    <td><strong>{t.paymentRef}</strong></td>
                    <td>{t.parcelNo}</td>
                    <td className="tabular">
                      <strong>₹{Number(t.amount || 0).toFixed(2)}</strong>
                      {refundedAmt > 0 && (
                        <div style={{ fontSize: '11px', color: '#B91C1C' }}>
                          Refund: -₹{refundedAmt.toFixed(2)} • Net: ₹{netAmt.toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td>{t.paymentMode}</td>
                    <td>
                      <span className={`badge ${t.paymentStatus === 'REFUNDED' ? 'badge-RETURNED' : t.paymentStatus === 'PARTIALLY_REFUNDED' ? 'badge-OUT' : 'badge-DELIVERED'}`}>
                        {t.paymentStatus}
                      </span>
                    </td>
                    <td>{t.collectedByName || '—'}</td>
                    <td style={{ fontSize: '12px' }}>{formatBookedDateTime(t.collectedAt)}</td>
                    <td>
                      {refundable > 0 && t.paymentStatus !== 'REFUNDED' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => {
                            setRefundTarget(t);
                            setRefundForm({ amount: String(refundable.toFixed(2)), reason: 'Customer adjustment' });
                          }}
                        >
                          <RotateCcw size={12} /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Refund History Ledger ({refunds.length})</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Refund Ref</th>
                <th>Original Payment</th>
                <th>Parcel</th>
                <th>Refund Amount</th>
                <th>Reason</th>
                <th>Refunded By</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {refunds.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '16px' }}>No refunds recorded in selected period.</td></tr>
              ) : (
                refunds.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.refundRef}</strong></td>
                    <td>{r.paymentRef}</td>
                    <td>{r.parcelNo}</td>
                    <td className="tabular" style={{ color: '#B91C1C', fontWeight: 700 }}>-₹{Number(r.refundAmount || 0).toFixed(2)}</td>
                    <td>{r.reason}</td>
                    <td>{r.refundedByName || 'Admin'}</td>
                    <td style={{ fontSize: '12px' }}>{formatBookedDateTime(r.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {collectTarget && (
        <div className="modal-backdrop" onClick={() => setCollectTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: '10px' }}>
              <IndianRupee size={16} style={{ display: 'inline' }} /> Collect Payment — {collectTarget.parcelNo}
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Balance due: <strong>₹{Number(collectTarget.balanceAmount || 0).toFixed(2)}</strong> (partial payment supported).
            </p>
            <form onSubmit={handleCollectSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="number"
                step="0.01"
                min="1"
                max={collectTarget.balanceAmount}
                className="input"
                value={collectForm.amount}
                onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                required
              />
              <select
                className="input"
                value={collectForm.paymentMode}
                onChange={(e) => setCollectForm({ ...collectForm, paymentMode: e.target.value })}
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="OTHER">Other</option>
              </select>
              <input
                className="input"
                placeholder="Notes"
                value={collectForm.notes}
                onChange={(e) => setCollectForm({ ...collectForm, notes: e.target.value })}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setCollectTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Recording...' : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {refundTarget && (
        <div className="modal-backdrop" onClick={() => setRefundTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: '10px' }}>
              <RotateCcw size={16} style={{ display: 'inline' }} /> Refund Payment — {refundTarget.paymentRef}
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Parcel: <strong>{refundTarget.parcelNo}</strong> • Refundable balance: <strong>₹{Math.max(0, Number(refundTarget.amount || 0) - Number(refundTarget.refundedAmount || 0)).toFixed(2)}</strong>
            </p>
            <form onSubmit={handleRefundSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label className="form-label">Refund Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={Math.max(0, Number(refundTarget.amount || 0) - Number(refundTarget.refundedAmount || 0))}
                className="input tabular"
                value={refundForm.amount}
                onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                required
              />
              <label className="form-label">Refund Reason *</label>
              <input
                className="input"
                placeholder="Reason for partial/full refund"
                value={refundForm.reason}
                onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setRefundTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Processing...' : 'Confirm Refund'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
