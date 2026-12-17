import { useEffect, useMemo, useState } from 'react';
import { Download, IndianRupee, Plus, RotateCcw } from 'lucide-react';
import {
  collectPayment,
  downloadParcelsCsv,
  listParcels,
  listPayments,
  refundPayment,
} from '../api/parcelApi';
import TruckLoader from '../components/TruckLoader';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectForm, setCollectForm] = useState({ amount: '', paymentMode: 'CASH', notes: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [txs, allParcels] = await Promise.all([
        listPayments({ from, to, mode, search }),
        listParcels(),
      ]);
      setPayments(txs || []);
      setParcels(allParcels || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([listPayments({ from, to, mode }), listParcels()])
      .then(([txs, allParcels]) => {
        if (!active) return;
        setPayments(txs || []);
        setParcels(allParcels || []);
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

  const totalCollected = useMemo(
    () => payments.filter((t) => t.paymentStatus === 'SUCCESS').reduce((s, t) => s + Number(t.amount || 0), 0),
    [payments]
  );
  const totalPending = useMemo(
    () => pendingParcels.reduce((s, p) => s + Number(p.balanceAmount || 0), 0),
    [pendingParcels]
  );

  async function handleCollectSubmit(e) {
    e.preventDefault();
    if (!collectTarget) return;
    setSaving(true);
    setError('');
    try {
      await collectPayment(collectTarget.parcelNo, {
        amount: Number(collectForm.amount),
        paymentMode: collectForm.paymentMode,
        notes: collectForm.notes,
      });
      setCollectTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Collection failed.');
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
        <button type="button" className="btn btn-secondary" onClick={() => downloadParcelsCsv(from, to)}>
          <Download size={15} /> Export Excel (CSV)
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Collected (Filtered Ledger)</div>
          <div className="kpi-value tabular">₹{totalCollected.toFixed(2)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Outstanding Balance ({pendingParcels.length} parcels)</div>
          <div className="kpi-value tabular">₹{totalPending.toFixed(2)}</div>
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
              {payments.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.paymentRef}</strong></td>
                  <td>{t.parcelNo}</td>
                  <td className="tabular"><strong>₹{Number(t.amount || 0).toFixed(2)}</strong></td>
                  <td>{t.paymentMode}</td>
                  <td><span className={`badge ${t.paymentStatus === 'REFUNDED' ? 'badge-RETURNED' : 'badge-DELIVERED'}`}>{t.paymentStatus}</span></td>
                  <td>{t.collectedByName || '—'}</td>
                  <td style={{ fontSize: '12px' }}>{formatBookedDateTime(t.collectedAt)}</td>
                  <td>
                    {t.paymentStatus !== 'REFUNDED' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => {
                          if (window.confirm(`Mark transaction ${t.paymentRef} (₹${t.amount}) as refunded?`)) {
                            refundPayment(t.id, 'Admin refund').then(load).catch((e) => setError(e.message));
                          }
                        }}
                      >
                        <RotateCcw size={12} /> Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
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
    </div>
  );
}
