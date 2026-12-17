import { useEffect, useState } from 'react';
import { Plus, UserCheck } from 'lucide-react';
import { createStaff, listStaff, toggleStaff, updateStaff } from '../api/parcelApi';
import TruckLoader from '../components/TruckLoader';

export default function StaffManagementPage() {
  const [staffList, setStaffList] = useState([]);
  const [includeInactive, setIncludeInactive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    username: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    vehicleNo: '',
    assignedAreas: '',
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const rows = await listStaff(includeInactive);
      setStaffList(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load staff.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listStaff(includeInactive)
      .then((rows) => {
        if (active) {
          setStaffList(rows || []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load staff.');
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
    setForm({ username: '', password: '', name: '', phone: '', email: '', vehicleNo: '', assignedAreas: '' });
  }

  function openEdit(s) {
    setEditing(s);
    setForm({
      username: s.username || '',
      password: '',
      name: s.name || '',
      phone: s.phone || '',
      email: s.email || '',
      vehicleNo: s.vehicleNo || '',
      assignedAreas: s.assignedAreas || '',
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing?.isNew) {
        await createStaff(form);
      } else {
        await updateStaff(editing.id, form);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to save staff.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="page-subtitle">Create delivery staff accounts, assign areas/vehicles, and monitor collections.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Show Inactive
          </label>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={15} /> Add Staff
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <TruckLoader label="Loading staff performance..." />}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code / Staff</th>
                <th>Phone & Vehicle</th>
                <th>Assigned Areas</th>
                <th>Assigned</th>
                <th>Delivered</th>
                <th>Cash / UPI</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staffList.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.staffCode} • @{s.username}</div>
                  </td>
                  <td>
                    <div className="tabular">{s.phone || '—'}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.vehicleNo || 'No vehicle'}</div>
                  </td>
                  <td style={{ fontSize: '12px' }}>{s.assignedAreas || '—'}</td>
                  <td className="tabular">{s.assignedCount}</td>
                  <td className="tabular">{s.deliveredCount}</td>
                  <td className="tabular">
                    <strong>₹{Number(s.collectedTotal || 0).toFixed(0)}</strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      Cash ₹{Number(s.collectedCash || 0).toFixed(0)} • UPI ₹{Number(s.collectedUpi || 0).toFixed(0)}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${s.active ? 'badge-DELIVERED' : 'badge-RETURNED'}`}>
                      {s.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => openEdit(s)}>Edit</button>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => toggleStaff(s.id).then(load).catch((e) => setError(e.message))}
                    >
                      {s.active ? 'Deactivate' : 'Activate'}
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
              <UserCheck size={16} style={{ display: 'inline', marginRight: '6px' }} />
              {editing.isNew ? 'Create Staff Account' : `Edit ${editing.name}`}
            </h3>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {editing.isNew && (
                <input className="input" placeholder="Username *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
              )}
              <input className="input" placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="input" placeholder="10-Digit Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className="input" placeholder="Vehicle No (e.g. TN-30-A-1021)" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })} />
              <input className="input" placeholder="Assigned Areas (comma separated)" value={form.assignedAreas} onChange={(e) => setForm({ ...form, assignedAreas: e.target.value })} />
              <input
                type="password"
                className="input"
                placeholder={editing.isNew ? 'Initial Password (min 6 chars) *' : 'Reset Password (optional)'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={Boolean(editing.isNew)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Staff'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
