import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  MapPin,
  MessageCircle,
  Package,
  PackagePlus,
  RotateCcw,
  Share2,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { createParcel, listAreas, photoFullUrl, uploadParcelPhoto } from '../api/parcelApi';
import PhonePromptModal from '../components/PhonePromptModal';
import ShopSelector from '../components/ShopSelector';
import SubmitTruckButton from '../components/SubmitTruckButton';
import TruckLoader from '../components/TruckLoader';
import {
  buildWhatsAppUrl,
  extractTenDigitPhone,
  formatBookedDateTime,
  shareOrDownloadReceiptPdf,
} from '../utils/parcelReceipt';

const AREA_SUGGESTIONS = [
  'Ammapet',
  'Shevapet',
  'Hasthampatti',
  'Suramangalam',
  'Gugai',
  'Fairlands',
  'Omalur',
  'Kadayampatti',
  'Pannapatti',
  'Chinna Tirupathi',
  'Tharamangalam',
];

const PAYMENT_OPTIONS = [
  { id: 'PAID', title: 'PAID', desc: 'Collected now' },
  { id: 'TOPAY', title: 'TOPAY', desc: 'Collect at door' },
  { id: 'ACCOUNT', title: 'ACCOUNT', desc: 'Shop credit' },
];

const INITIAL_FORM = {
  shopName: '',
  deliveryShop: '',
  broughtBy: 'Shop',
  senderPhone: '',
  receiverAddr: '',
  area: '',
  boxCount: 1,
  amount: '',
  paymentType: 'TOPAY',
  paymentMode: '',
};

export default function AddParcelPage({ onOpenReceipt }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdParcel, setCreatedParcel] = useState(null);
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [areaRates, setAreaRates] = useState([]);
  const [manualAmount, setManualAmount] = useState(false);

  useEffect(() => {
    listAreas()
      .then((rows) => setAreaRates(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  }, []);

  function findAreaRate(areaName) {
    const clean = (areaName || '').trim().toLowerCase();
    if (!clean) return null;
    return areaRates.find((a) => a.name.toLowerCase() === clean) || null;
  }

  function updateField(field, value) {
    if (field === 'amount') {
      setManualAmount(true);
    }
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if ((field === 'area' || field === 'boxCount') && !manualAmount) {
        const rate = findAreaRate(field === 'area' ? value : next.area);
        if (rate?.pricePerBox) {
          const boxes = Math.max(1, Number(field === 'boxCount' ? value : next.boxCount) || 1);
          next.amount = String((Number(rate.pricePerBox) * boxes).toFixed(2));
        }
      }
      if (field === 'area') {
        const rate = findAreaRate(value);
        if (rate?.pricePerBox) {
          setManualAmount(false);
          const boxes = Math.max(1, Number(next.boxCount) || 1);
          next.amount = String((Number(rate.pricePerBox) * boxes).toFixed(2));
        }
      }
      return next;
    });
  }

  function handlePaymentTypeChange(type) {
    setForm((prev) => ({
      ...prev,
      paymentType: type,
      paymentMode: type === 'PAID' ? prev.paymentMode || 'CASH' : '',
    }));
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview('');
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const matchedArea = findAreaRate(form.area);
      const payload = {
        shopName: form.shopName.trim(),
        deliveryShop: form.deliveryShop.trim() || null,
        broughtBy: form.broughtBy.trim() || 'Shop',
        senderPhone: form.senderPhone.trim() || null,
        receiverAddr: form.receiverAddr.trim(),
        area: form.area.trim(),
        areaId: matchedArea?.id || null,
        boxCount: Number(form.boxCount) || 1,
        amount: Number(form.amount),
        paymentType: form.paymentType,
        paymentMode: form.paymentType === 'PAID' ? form.paymentMode : null,
      };

      let saved = await createParcel(payload);
      if (photoFile) {
        saved = await uploadParcelPhoto(saved.parcelNo, photoFile);
      }

      setCreatedParcel(saved);
      setForm(INITIAL_FORM);
      setPhotoFile(null);
      setPhotoPreview('');
    } catch (err) {
      setError(err.message || 'Failed to create parcel.');
    } finally {
      setSubmitting(false);
    }
  }

  const parsedAmount = Number(form.amount || 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Add Parcel</h1>
          <p className="page-subtitle">
            Simple parcel intake with auto-generated waybill number and live preview.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      {createdParcel && (
        <div className="alert alert-success" role="status" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <CheckCircle2 size={18} />
            <span>
              Booked <strong>{createdParcel.parcelNo}</strong> for{' '}
              <strong>{createdParcel.shopName}</strong> (₹{Number(createdParcel.amount).toFixed(2)} •{' '}
              {createdParcel.paymentType} • {formatBookedDateTime(createdParcel.bookedDate)})
            </span>
            {createdParcel.photoUrl && (
              <img
                src={photoFullUrl(createdParcel.photoUrl)}
                alt={createdParcel.parcelNo}
                className="photo-thumb"
              />
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-whatsapp btn-sm"
              onClick={() => {
                const valid10 = extractTenDigitPhone(createdParcel.senderPhone);
                if (!valid10) {
                  setPhonePromptParcel(createdParcel);
                  return;
                }
                window.open(buildWhatsAppUrl(createdParcel, valid10), '_blank', 'noopener,noreferrer');
              }}
            >
              <MessageCircle size={14} />
              Send on WhatsApp
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={sharingPdf}
              onClick={async () => {
                setSharingPdf(true);
                try {
                  await shareOrDownloadReceiptPdf(createdParcel);
                } catch (err) {
                  setError(err.message || 'Could not generate PDF.');
                } finally {
                  setSharingPdf(false);
                }
              }}
            >
              <Share2 size={14} />
              {sharingPdf ? 'PDF...' : 'Share PDF'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm btn-cta-animated"
              onClick={() => onOpenReceipt(createdParcel.parcelNo)}
            >
              <FileText size={14} />
              Open Receipt
            </button>
          </div>
        </div>
      )}

      <form className="add-parcel-layout" onSubmit={handleSubmit}>
        {/* Left Clean Intake Form */}
        <div className="card booking-simple-card">
          <div className="booking-card-top-accent" aria-hidden="true" />

          {/* Section 1: Shop & Sender */}
          <div className="booking-section">
            <div className="booking-section-head">
              <span className="booking-section-icon" aria-hidden="true">
                <Store size={14} />
              </span>
              <h2 className="section-title">Shop &amp; Sender</h2>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="shopName">
                  Pickup Shop *
                </label>
                <ShopSelector
                  id="shopName"
                  value={form.shopName}
                  shopType="PICKUP"
                  placeholder="Search pickup shop..."
                  required
                  onSelectShop={(shop, isTyping = false) =>
                    setForm((prev) => ({
                      ...prev,
                      shopName: shop.name,
                      senderPhone: !isTyping && !prev.senderPhone && shop.phone ? shop.phone : prev.senderPhone,
                    }))
                  }
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="deliveryShop">
                  Delivery Shop <span className="label-optional">(optional)</span>
                </label>
                <ShopSelector
                  id="deliveryShop"
                  value={form.deliveryShop}
                  shopType="DELIVERY"
                  placeholder="Search delivery shop..."
                  onSelectShop={(shop, isTyping = false) =>
                    setForm((prev) => ({
                      ...prev,
                      deliveryShop: shop.name,
                      area: !isTyping && !prev.area && shop.area ? shop.area : prev.area,
                      receiverAddr: !isTyping && !prev.receiverAddr && shop.address ? shop.address : prev.receiverAddr,
                    }))
                  }
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="broughtBy">
                  Brought By
                </label>
                <input
                  id="broughtBy"
                  className="input"
                  placeholder="Shop / Person name"
                  value={form.broughtBy}
                  onChange={(e) => updateField('broughtBy', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="senderPhone">
                  Sender Mobile
                </label>
                <input
                  id="senderPhone"
                  type="tel"
                  className="input"
                  placeholder="e.g., 9876543210"
                  value={form.senderPhone}
                  onChange={(e) => updateField('senderPhone', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Delivery & Payment */}
          <div className="booking-section">
            <div className="booking-section-head">
              <span className="booking-section-icon" aria-hidden="true">
                <MapPin size={14} />
              </span>
              <h2 className="section-title">Delivery &amp; Charges</h2>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="area">
                  Delivery Area *
                </label>
                <input
                  id="area"
                  list="area-list"
                  className="input"
                  placeholder="e.g., Ammapet or Omalur"
                  value={form.area}
                  onChange={(e) => updateField('area', e.target.value)}
                  required
                />
                <datalist id="area-list">
                  {(areaRates.length > 0 ? areaRates.map((a) => a.name) : AREA_SUGGESTIONS).map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
                {findAreaRate(form.area)?.pricePerBox && (
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px', display: 'block' }}>
                    Configured rate: ₹{Number(findAreaRate(form.area).pricePerBox).toFixed(2)} / box
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="boxCount">
                  Box Count *
                </label>
                <input
                  id="boxCount"
                  type="number"
                  min="1"
                  className="input tabular"
                  value={form.boxCount}
                  onChange={(e) => updateField('boxCount', e.target.value)}
                  required
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="receiverAddr">
                  Receiver Address *
                </label>
                <input
                  id="receiverAddr"
                  className="input"
                  placeholder="Door No, Street, Landmark"
                  value={form.receiverAddr}
                  onChange={(e) => updateField('receiverAddr', e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="amount">
                  Freight Amount (₹) *
                </label>
                <input
                  id="amount"
                  type="number"
                  min="1"
                  step="0.01"
                  className="input tabular"
                  style={{ fontWeight: 700 }}
                  placeholder="150"
                  value={form.amount}
                  onChange={(e) => updateField('amount', e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <span className="form-label">
                  Payment Mode {form.paymentType === 'PAID' ? '*' : ''}
                </span>
                {form.paymentType === 'PAID' ? (
                  <div className="seg-group">
                    {['CASH', 'UPI'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className={`seg-btn ${form.paymentMode === mode ? 'active' : ''}`}
                        onClick={() => updateField('paymentMode', mode)}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="payment-hint-box">
                    {form.paymentType === 'TOPAY'
                      ? 'Collected on delivery (Cash / UPI)'
                      : 'Added to shop pending ledger'}
                  </div>
                )}
              </div>

              <div className="form-field full">
                <span className="form-label">Payment Type *</span>
                <div className="payment-type-cards">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`payment-option-card ${form.paymentType === opt.id ? 'active' : ''}`}
                      onClick={() => handlePaymentTypeChange(opt.id)}
                    >
                      <span className="payment-option-top">
                        <strong>{opt.title}</strong>
                        <span className="payment-option-dot" aria-hidden="true" />
                      </span>
                      <span className="payment-option-desc">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="parcelPhoto">
                  Box Photo <span className="label-optional">(optional)</span>
                </label>
                <div className="photo-dropzone">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <label
                      htmlFor="parcelPhoto"
                      className="btn btn-secondary btn-sm btn-upload-animated"
                      style={{ cursor: 'pointer' }}
                    >
                      <Camera size={14} />
                      {photoFile ? 'Change Photo' : 'Add Photo'}
                    </label>
                    <input
                      id="parcelPhoto"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    {!photoPreview && (
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Upload size={13} /> JPG, PNG or WEBP
                      </span>
                    )}
                  </div>

                  {photoPreview && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img
                        src={photoPreview}
                        alt="Preview"
                        style={{
                          width: '42px',
                          height: '42px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <span style={{ fontSize: '12px', color: 'var(--text-primary)', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {photoFile?.name}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        aria-label="Remove photo"
                        onClick={() => {
                          setPhotoFile(null);
                          setPhotoPreview('');
                        }}
                      >
                        <Trash2 size={13} color="#dc2626" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Clean Summary Card */}
        <aside className="card ticket-summary-card">
          <div className="ticket-summary-head">
            <div>
              <div className="ticket-summary-eyebrow">Booking Preview</div>
              <div className="ticket-summary-title">Parcel Ticket</div>
            </div>
            <span className="ticket-summary-badge" aria-hidden="true">
              <Package size={16} />
            </span>
          </div>

          <div className="ticket-summary-body">
            <div className="ticket-route-visual">
              <div style={{ minWidth: 0 }}>
                <div className="summary-mini-label">From</div>
                <div className="summary-mini-val">{form.shopName || 'Pickup Shop'}</div>
              </div>
              <div className="ticket-route-line" aria-hidden="true">
                <span className="ticket-route-dash" />
                <MapPin size={14} />
                <span className="ticket-route-dash" />
              </div>
              <div style={{ textAlign: 'right', minWidth: 0 }}>
                <div className="summary-mini-label">To</div>
                <div className="summary-mini-val">{form.area || form.deliveryShop || 'Area'}</div>
              </div>
            </div>

            <div className="summary-rows">
              <div className="summary-row">
                <span>Delivery Shop</span>
                <strong>{form.deliveryShop || 'Direct'}</strong>
              </div>
              <div className="summary-row">
                <span>Brought By</span>
                <strong>{form.broughtBy || 'Shop'}</strong>
              </div>
              <div className="summary-row">
                <span>Sender Mobile</span>
                <strong className="tabular">{form.senderPhone || '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Boxes</span>
                <strong className="tabular">{form.boxCount || 1}</strong>
              </div>
              <div className="summary-row">
                <span>Payment</span>
                <span>
                  <span className={`badge badge-${form.paymentType}`}>{form.paymentType}</span>{' '}
                  {form.paymentMode && <strong>({form.paymentMode})</strong>}
                </span>
              </div>
            </div>

            {photoPreview && (
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <img
                  src={photoPreview}
                  alt="Parcel Box"
                  style={{ width: '100%', maxHeight: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                />
              </div>
            )}

            <div className="summary-total-box">
              <span>Total Freight</span>
              <strong className="tabular">₹{parsedAmount > 0 ? parsedAmount.toFixed(2) : '0.00'}</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
              <SubmitTruckButton
                type="submit"
                className="btn btn-primary btn-cta-animated"
                loading={submitting}
                loadingLabel="Booking..."
                style={{ width: '100%', height: '40px' }}
              >
                <PackagePlus size={16} />
                Confirm &amp; Book Parcel
              </SubmitTruckButton>
              {submitting && <TruckLoader compact label="Saving parcel..." />}
              <button
                type="button"
                className="btn btn-secondary btn-reset-animated"
                style={{ width: '100%' }}
                onClick={() => {
                  setForm(INITIAL_FORM);
                  setPhotoFile(null);
                  setPhotoPreview('');
                  setError('');
                }}
              >
                <RotateCcw size={14} />
                Clear Form
              </button>
            </div>
          </div>
        </aside>
      </form>

      {phonePromptParcel && (
        <PhonePromptModal
          parcel={phonePromptParcel}
          onClose={() => setPhonePromptParcel(null)}
          onSaved={(updated) => {
            setCreatedParcel(updated);
            setPhonePromptParcel(null);
            window.open(buildWhatsAppUrl(updated, updated.senderPhone), '_blank', 'noopener,noreferrer');
          }}
        />
      )}
    </div>
  );
}
