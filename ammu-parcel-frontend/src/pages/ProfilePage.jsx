import { useState } from 'react';
import { KeyRound, Save, User } from 'lucide-react';
import { changePassword, updateProfile } from '../api/parcelApi';

export default function ProfilePage({ user, onUserUpdated }) {
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
    vehicleNo: user?.vehicleNo || '',
  });
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleSaveProfile(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSavingProfile(true);
    try {
      const updated = await updateProfile(form);
      onUserUpdated?.(updated);
      setMsg('Profile updated successfully.');
    } catch (error) {
      setErr(error.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setErr('New password and confirmation do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMsg(res.message || 'Password updated.');
    } catch (error) {
      setErr(error.message || 'Password change failed.');
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your account contact details and security password ({user?.role}).</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <User size={16} /> Profile Information
          </h2>
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="form-field">
              <label className="form-label">Full Name *</label>
              <input className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">10-Digit Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Address</label>
              <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            {user?.role === 'STAFF' && (
              <div className="form-field">
                <label className="form-label">Vehicle No</label>
                <input className="input" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })} />
              </div>
            )}
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={15} /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: '18px' }}>
          <h2 className="card-title" style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <KeyRound size={16} /> Change Password
          </h2>
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="form-field">
              <label className="form-label">Current Password *</label>
              <input
                type="password"
                className="input"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">New Password *</label>
              <input
                type="password"
                className="input"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Confirm New Password *</label>
              <input
                type="password"
                className="input"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={savingPwd}>
              <KeyRound size={15} /> {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
