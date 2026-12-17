import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, LogIn, Mail, Package, Phone, User, UserPlus } from 'lucide-react';
import { forgotPassword, login, resetPassword, signupCustomer } from '../api/parcelApi';
import { TrackingBackdrop } from '../components/CourierIllustrations';
import SubmitTruckButton from '../components/SubmitTruckButton';

const REMEMBER_USER_KEY = 'ammu_remember_username';
const ROLES = [
  { id: 'ADMIN', label: 'Admin' },
  { id: 'STAFF', label: 'Staff' },
  { id: 'CUSTOMER', label: 'Customer' },
];

export default function LoginPage({ initialMessage = '', onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [selectedRole, setSelectedRole] = useState('');
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_USER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_USER_KEY));
    } catch {
      return false;
    }
  });

  // Signup state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Forgot/Reset password state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [generatedCodePreview, setGeneratedCodePreview] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [info, setInfo] = useState('');

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser) {
      setError('Username, phone, or email is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const auth = await login(cleanUser, password, selectedRole);
      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_USER_KEY, cleanUser);
        } else {
          localStorage.removeItem(REMEMBER_USER_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      onLoginSuccess(auth);
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !password) {
      setError('Full name, 10-digit phone number, and password are required.');
      return;
    }
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const auth = await signupCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        address: address.trim() || null,
        password,
      });
      onLoginSuccess(auth);
    } catch (err) {
      setError(err.message || 'Signup failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestResetCode(e) {
    e.preventDefault();
    if (!resetIdentifier.trim()) {
      setError('Enter your phone number, email, or username.');
      return;
    }
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await forgotPassword(resetIdentifier.trim());
      setGeneratedCodePreview(res.resetToken || '');
      setInfo(`${res.message} Code: ${res.resetToken}`);
    } catch (err) {
      setError(err.message || 'Could not initiate password reset.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmReset(e) {
    e.preventDefault();
    if (!resetCode.trim() || !newPassword) {
      setError('Enter the 6-digit reset code and a new password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await resetPassword({
        identifier: resetIdentifier.trim(),
        resetToken: resetCode.trim(),
        newPassword,
      });
      setMode('login');
      setUsername(resetIdentifier.trim());
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setGeneratedCodePreview('');
      setInfo('Password reset successful. Sign in with your new password.');
    } catch (err) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="signin-screen">
      <TrackingBackdrop />

      <div className="signin-shell">
        <div className="signin-card">
          <div className="signin-card-accent" aria-hidden="true" />

          <div className="signin-brand">
            <div className="signin-brand-mark" aria-hidden="true">
              <Package size={18} strokeWidth={2.2} />
            </div>
            <div>
              <div className="signin-brand-eyebrow">Express Parcel Dispatch</div>
              <div className="signin-brand-name">AMMU PARCEL SERVICE</div>
            </div>
          </div>

          <div className="signin-divider" />

          <h1 className="signin-heading">
            {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Customer Registration' : 'Reset Password'}
          </h1>
          <p className="signin-subtext">
            {mode === 'login'
              ? 'Sign in with phone, email, or username.'
              : mode === 'signup'
              ? 'Create a customer account to track and manage parcels.'
              : 'Request a reset code to update your password.'}
          </p>

          {error && (
            <div className="alert alert-error signin-alert" role="alert">
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="alert alert-success signin-alert" role="status">
              <span>{info}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="signin-form">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginBottom: '4px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedRole('')}
                  className={`btn btn-xs ${selectedRole === '' ? 'btn-secondary' : 'btn-outline'}`}
                >
                  Auto
                </button>
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`btn btn-xs ${selectedRole === r.id ? 'btn-secondary' : 'btn-outline'}`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="form-field">
                <label className="form-label signin-label" htmlFor="loginUser">
                  Phone / Email / Username
                </label>
                <div className="signin-input-wrap">
                  <User size={14} className="signin-input-icon" />
                  <input
                    id="loginUser"
                    type="text"
                    className="input signin-input"
                    placeholder="Phone, email or username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label signin-label" htmlFor="loginPass">
                  Password
                </label>
                <div className="signin-input-wrap">
                  <Lock size={14} className="signin-input-icon" />
                  <input
                    id="loginPass"
                    type={showPassword ? 'text' : 'password'}
                    className="input signin-input signin-input-pass"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="signin-options-row">
                <label className="remember-check">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="button"
                  className="forgot-link-btn"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setResetIdentifier(username);
                    setMode('forgot');
                  }}
                >
                  Forgot Password?
                </button>
              </div>

              <SubmitTruckButton
                type="submit"
                className="btn btn-primary signin-submit-btn"
                loading={submitting}
                loadingLabel="Signing in..."
              >
                <LogIn size={16} />
                {selectedRole ? `Sign In (${selectedRole})` : 'Sign In'}
              </SubmitTruckButton>

              <div style={{ textAlign: 'center', marginTop: '6px' }}>
                <button
                  type="button"
                  className="forgot-link-btn"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('signup');
                  }}
                >
                  New Customer? Create Account
                </button>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="signin-form">
              <div className="form-field">
                <label className="form-label signin-label">Full Name *</label>
                <div className="signin-input-wrap">
                  <User size={14} className="signin-input-icon" />
                  <input
                    type="text"
                    className="input signin-input"
                    placeholder="Customer or shop name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label signin-label">10-Digit Phone *</label>
                <div className="signin-input-wrap">
                  <Phone size={14} className="signin-input-icon" />
                  <input
                    type="tel"
                    className="input signin-input"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label signin-label">Email</label>
                <div className="signin-input-wrap">
                  <Mail size={14} className="signin-input-icon" />
                  <input
                    type="email"
                    className="input signin-input"
                    placeholder="Optional email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label signin-label">Address</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Optional pickup/delivery address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label signin-label">Password *</label>
                <div className="signin-input-wrap">
                  <Lock size={14} className="signin-input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input signin-input signin-input-pass"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <SubmitTruckButton
                type="submit"
                className="btn btn-primary signin-submit-btn"
                loading={submitting}
                loadingLabel="Creating account..."
              >
                <UserPlus size={16} />
                Create Customer Account
              </SubmitTruckButton>

              <div style={{ textAlign: 'center', marginTop: '6px' }}>
                <button type="button" className="forgot-link-btn" onClick={() => setMode('login')}>
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={generatedCodePreview ? handleConfirmReset : handleRequestResetCode} className="signin-form">
              <div className="form-field">
                <label className="form-label signin-label">Phone, Email, or Username *</label>
                <div className="signin-input-wrap">
                  <User size={14} className="signin-input-icon" />
                  <input
                    type="text"
                    className="input signin-input"
                    placeholder="9876543210 or email"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                  />
                </div>
              </div>

              {generatedCodePreview && (
                <>
                  <div className="form-field">
                    <label className="form-label signin-label">6-Digit Reset Code *</label>
                    <div className="signin-input-wrap">
                      <KeyRound size={14} className="signin-input-icon" />
                      <input
                        type="text"
                        className="input signin-input"
                        placeholder="Enter 6-digit code"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label signin-label">New Password *</label>
                    <div className="signin-input-wrap">
                      <Lock size={14} className="signin-input-icon" />
                      <input
                        type="password"
                        className="input signin-input"
                        placeholder="Minimum 6 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <SubmitTruckButton
                type="submit"
                className="btn btn-primary signin-submit-btn"
                loading={submitting}
                loadingLabel={generatedCodePreview ? 'Updating...' : 'Sending code...'}
              >
                <KeyRound size={16} />
                {generatedCodePreview ? 'Update Password' : 'Send Reset Code'}
              </SubmitTruckButton>

              <div style={{ textAlign: 'center', marginTop: '6px' }}>
                <button
                  type="button"
                  className="forgot-link-btn"
                  onClick={() => {
                    setGeneratedCodePreview('');
                    setMode('login');
                  }}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
