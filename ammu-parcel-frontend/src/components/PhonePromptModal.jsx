import { useState } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { updateParcelPhone } from '../api/parcelApi';
import SubmitTruckButton from './SubmitTruckButton';
import { extractTenDigitPhone } from '../utils/parcelReceipt';

/**
 * Prompts for a 10-digit WhatsApp phone number if missing/invalid, saves it to backend,
 * and passes the updated parcel back so WhatsApp opens immediately.
 */
export default function PhonePromptModal({ parcel, onClose, onSaved }) {
  const [phoneInput, setPhoneInput] = useState(() => {
    const digits = String(parcel?.senderPhone || '').replace(/\D/g, '');
    return digits.slice(-10);
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!parcel) return null;

  async function handleSaveAndSend(e) {
    e.preventDefault();
    const valid10 = extractTenDigitPhone(phoneInput);
    if (!valid10) {
      setError('Enter a valid 10-digit mobile number (e.g., 9876543210).');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const updated = await updateParcelPhone(parcel.parcelNo, valid10);
      onSaved(updated);
    } catch (err) {
      setError(err.message || 'Failed to save phone number.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Enter WhatsApp Number">
      <div className="glass-card modal-box" style={{ maxWidth: '390px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '15px', color: 'var(--navy-primary)', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <MessageCircle size={16} color="#16A34A" />
            WhatsApp Number Required
          </h2>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
          Enter a 10-digit mobile number for parcel <strong>{parcel.parcelNo}</strong> ({parcel.shopName}) to save and open WhatsApp.
        </p>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '10px', fontSize: '12px' }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSaveAndSend} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-field">
            <label className="form-label" htmlFor="waPhoneInput">
              10-Digit Mobile Number *
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="wa-prefix-pill">+91</span>
              <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                <Phone size={13} style={{ position: 'absolute', left: '10px', color: '#94A3B8' }} />
                <input
                  id="waPhoneInput"
                  type="tel"
                  maxLength={10}
                  className="input"
                  style={{ paddingLeft: '30px' }}
                  placeholder="9876543210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  autoFocus
                  required
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <SubmitTruckButton
              type="submit"
              className="btn btn-whatsapp btn-sm"
              loading={saving}
              loadingLabel="Saving..."
            >
              <MessageCircle size={13} />
              Save &amp; Send on WhatsApp
            </SubmitTruckButton>
          </div>
        </form>
      </div>
    </div>
  );
}
