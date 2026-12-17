import { useEffect, useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { createArea, listAreas, toggleArea, updateArea } from '../api/parcelApi';
import TruckLoader from '../components/TruckLoader';

export default function AreasRatesPage() {
  const [areas, setAreas] = useState([]);
  const [includeInactive, setIncludeInactive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', pricePerBox: '' });
  const [saving, setSaving] = useState(false);

  async function load(inc = includeInactive) {
    setLoading(true);
    try {
      const rows = await listAreas(inc);
      setAreas(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load areas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listAreas(includeInactive)
      .then((rows) => {
        if (active) {
          setAreas(rows || []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load areas.');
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
    setForm({ name: '', code: '', pricePerBox: '70' });
  }

  function openEdit(a) {
    setEditing(a);
    setForm({
      name: a.name || '',
      code: a.code || '',
      pricePerBox: a.pricePerBox != null ? String(a.pricePerBox) : '',
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name,
        code: form.code,
        pricePerBox: Number(form.pricePerBox),
      };
      if (editing?.isNew) {
        await createArea(payload);
      } else {
        await updateArea(editing.id, payload);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to save area rate.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Delivery Areas & Rates</h1>
          <p className="page-subtitle">Configure price per box by destination area. New bookings pick up updated rates while past parcels retain original prices.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Show Disabled
          </label>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={15} /> Add Area & Rate
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <TruckLoader label="Loading delivery areas..." />}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Area Name</th>
                <th>Price Per Box</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.code}</strong></td>
                  <td>{a.name}</td>
                  <td className="tabular"><strong>₹{Number(a.pricePerBox || 0).toFixed(2)}</strong></td>
                  <td>
                    <span className={`badge ${a.active ? 'badge-DELIVERED' : 'badge-RETURNED'}`}>
                      {a.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => openEdit(a)}>Edit Rate</button>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => toggleArea(a.id).then(load).catch((e) => setError(e.message))}
                    >
                      {a.active ? 'Disable' : 'Enable'}
                    </button>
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
              <MapPin size={16} style={{ display: 'inline', marginRight: '6px' }} />
              {editing.isNew ? 'Add Delivery Area' : `Edit ${editing.name}`}
            </h3>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input className="input" placeholder="Area Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="input" placeholder="Short Code (e.g. AMP)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              <input
                type="number"
                step="0.01"
                min="1"
                className="input"
                placeholder="Price Per Box (₹) *"
                value={form.pricePerBox}
                onChange={(e) => setForm({ ...form, pricePerBox: e.target.value })}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Rate'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
