import { useEffect, useState } from 'react';
import { Eye, Plus, Search, Users } from 'lucide-react';
import {
  createCustomer,
  getCustomerParcels,
  listCustomers,
  toggleCustomer,
  updateCustomer,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import TruckLoader from '../components/TruckLoader';

export default function CustomersPage({ user, onOpenReceipt }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null); // null or customer object
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', area: '' });
  const [saving, setSaving] = useState(false);

  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [historyParcels, setHistoryParcels] = useState([]);

  async function load(q = search, inc = includeInactive) {
    setLoading(true);
    try {
      const rows = await listCustomers(q, inc);
      setCustomers(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listCustomers('', includeInactive)
      .then((rows) => {
        if (active) {
          setCustomers(rows || []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load customers.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [includeInactive]);

  function openNew() {
    setEditing({ isNew: true });
    setForm({ name: '', phone: '', email: '', address: '', area: '' });
  }

  function openEdit(c) {
    setEditing(c);
    setForm({
      name: c.name || '',
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      area: c.area || '',
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing?.isNew) {
        await createCustomer(form);
      } else {
        await updateCustomer(editing.id, form);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to save customer.');
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(c) {
    setHistoryCustomer(c);
    try {
      const rows = await getCustomerParcels(c.id);
      setHistoryParcels(rows || []);
    } catch {
      setHistoryParcels([]);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Customers Directory</h1>
          <p className="page-subtitle">Add, edit, deactivate customers and inspect parcel order history.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={15} /> Add Customer
        </button>
      </div>

      <div className="card" style={{ padding: '14px 16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Search customer name, phone, email, or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Show Inactive
          </label>
          <button type="submit" className="btn btn-secondary btn-sm">
            <Search size={14} /> Search
          </button>
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <TruckLoader label="Loading customers..." />}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Area</th>
                <th>Parcels</th>
                <th>Total Spend</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td className="tabular">{c.phone}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.area || '—'}</td>
                  <td className="tabular">{c.parcelCount}</td>
                  <td className="tabular">₹{Number(c.totalAmount || 0).toFixed(2)}</td>
                  <td>
                    <span className={`badge ${c.active ? 'badge-DELIVERED' : 'badge-RETURNED'}`}>
                      {c.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => openHistory(c)}>
                      <Eye size={12} /> History
                    </button>
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => openEdit(c)}>
                      Edit
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => toggleCustomer(c.id).then(load).catch((e) => setError(e.message))}
                      >
                        {c.active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: '12px' }}>
              <Users size={16} style={{ display: 'inline', marginRight: '6px' }} />
              {editing.isNew ? 'Add Customer' : `Edit ${editing.name}`}
            </h3>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input className="input" placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="input" placeholder="10-Digit Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className="input" placeholder="Area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
              <input className="input" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyCustomer && (
        <div className="modal-backdrop" onClick={() => setHistoryCustomer(null)}>
          <div className="modal-card" style={{ maxWidth: '640px', width: '94vw' }} onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: '10px' }}>
              Parcel History — {historyCustomer.name}
            </h3>
            <div className="table-wrap" style={{ maxHeight: '360px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parcel</th>
                    <th>Area</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {historyParcels.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '16px' }}>No parcels found.</td></tr>
                  ) : (
                    historyParcels.map((p) => (
                      <tr key={p.parcelNo}>
                        <td><strong>{p.parcelNo}</strong></td>
                        <td>{p.area}</td>
                        <td className="tabular">₹{Number(p.amount || 0).toFixed(2)}</td>
                        <td><StatusBadge status={p.status} /></td>
                        <td>
                          <button type="button" className="btn btn-outline btn-xs" onClick={() => { setHistoryCustomer(null); onOpenReceipt(p.parcelNo); }}>
                            Receipt
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setHistoryCustomer(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
