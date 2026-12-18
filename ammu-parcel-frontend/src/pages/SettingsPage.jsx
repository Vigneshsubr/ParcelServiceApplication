import { useEffect, useState } from 'react';
import { Save, Settings, Upload } from 'lucide-react';
import {
  getCompanySettings,
  listAuditLogs,
  photoFullUrl,
  updateCompanySettings,
  uploadCompanyLogo,
} from '../api/parcelApi';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function SettingsPage() {
  const [form, setForm] = useState({
    companyName: '',
    tagline: '',
    phone: '',
    email: '',
    address: '',
    gstNo: '',
    receiptHeader: '',
    receiptFooter: '',
    logoUrl: '',
  });
  const [logs, setLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    getCompanySettings()
      .then((cs) => setForm(cs || {}))
      .catch((e) => setErr(e.message || 'Failed to load company settings.'));
    listAuditLogs()
      .then((rows) => setLogs(rows || []))
      .catch(() => {});
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const updated = await updateCompanySettings(form);
      setForm(updated);
      setMsg('Company and receipt settings saved.');
    } catch (error) {
      setErr(error.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setMsg('');
    try {
      const updated = await uploadCompanyLogo(file);
      setForm(updated);
      setMsg('Company logo uploaded.');
    } catch (error) {
      setErr(error.message || 'Logo upload failed.');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Company Settings & Audit Logs</h1>
          <p className="page-subtitle">Configure organization details, upload company logo, customize receipt header/footer, and inspect audit history.</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Settings size={16} /> Branding & Receipt Configuration
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
            {form.logoUrl ? (
              <img src={photoFullUrl(form.logoUrl)} alt="Company Logo" style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover', border: '1px solid var(--border)' }} />
            ) : (
              <div style={{ width: '56px', height: '56px', borderRadius: '10px', background: 'var(--navy-primary)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
                AM
              </div>
            )}
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Upload Company Logo
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoChange} />
            </label>
          </div>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input className="input" placeholder="Company Name *" value={form.companyName || ''} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
            <input className="input" placeholder="Tagline" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            <input className="input" placeholder="Phone" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="input" placeholder="Email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="input" placeholder="Hub Address" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <input className="input" placeholder="GST No (Optional)" value={form.gstNo || ''} onChange={(e) => setForm({ ...form, gstNo: e.target.value })} />
            <input className="input" placeholder="Receipt Header Title" value={form.receiptHeader || ''} onChange={(e) => setForm({ ...form, receiptHeader: e.target.value })} />
            <textarea className="input" rows="2" placeholder="Receipt Footer Text" value={form.receiptFooter || ''} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} />
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px' }}>Recent Audit Trail</h2>
          <div className="table-wrap" style={{ maxHeight: '420px' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 60).map((log) => (
                  <tr key={log.id}>
                    <td>
                      <strong>{log.action}</strong>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>{log.entityType} {log.entityId}</div>
                    </td>
                    <td>{log.actorName || 'System'} <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>({log.actorRole})</span></td>
                    <td style={{ fontSize: '12px' }}>
                      <div>{log.details}</div>
                      {(log.previousValue || log.newValue) && (
                        <div style={{ fontSize: '11px', color: 'var(--navy-primary)', marginTop: '2px' }}>
                          {log.previousValue ? <span style={{ color: '#B91C1C' }}>{log.previousValue}</span> : null}
                          {log.previousValue && log.newValue ? ' → ' : null}
                          {log.newValue ? <span style={{ color: '#15803D', fontWeight: 600 }}>{log.newValue}</span> : null}
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '11.5px', whiteSpace: 'nowrap' }}>{formatBookedDateTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
