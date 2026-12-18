import { useEffect, useState } from 'react';
import {
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  QrCode,
  Search,
  Share2,
  Store,
  Truck,
} from 'lucide-react';
import { getParcel, listParcels, photoFullUrl } from '../api/parcelApi';
import ParcelQrCode from '../components/ParcelQrCode';
import PhonePromptModal from '../components/PhonePromptModal';
import StatusBadge from '../components/StatusBadge';
import SubmitTruckButton from '../components/SubmitTruckButton';
import TrackingProgress from '../components/TrackingProgress';
import TruckLoader from '../components/TruckLoader';
import {
  buildWhatsAppUrl,
  extractTenDigitPhone,
  formatBookedDateTime,
  formatShortDate,
  shareOrDownloadReceiptPdf,
} from '../utils/parcelReceipt';

export default function ReceiptPage({ initialParcelNo }) {
  const [lookupNo, setLookupNo] = useState(initialParcelNo || 'P001');
  const [recentParcels, setRecentParcels] = useState([]);
  const [parcel, setParcel] = useState(null);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadParcel(parcelNo) {
    const clean = (parcelNo || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setShareNote('');
    try {
      const data = await getParcel(clean);
      setParcel(data);
      setLookupNo(data.parcelNo);
      setWhatsappPhone(data.senderPhone || '');
    } catch (err) {
      setParcel(null);
      setError(err.message || 'Parcel not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    listParcels()
      .then((rows) => {
        setRecentParcels(rows);
        const target = initialParcelNo || rows[0]?.parcelNo || 'P001';
        loadParcel(target);
      })
      .catch(() => {
        loadParcel(initialParcelNo || 'P001');
      });
  }, [initialParcelNo]);

  function handleSendWhatsApp() {
    if (!parcel) return;
    const validPhone = extractTenDigitPhone(whatsappPhone || parcel.senderPhone);
    if (!validPhone) {
      setPhonePromptParcel(parcel);
      return;
    }
    const url = buildWhatsAppUrl(parcel, validPhone);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleSharePdf() {
    if (!parcel) return;
    setSharingPdf(true);
    setShareNote('');
    try {
      const res = await shareOrDownloadReceiptPdf(parcel);
      if (res.mode === 'downloaded') {
        setShareNote(`Downloaded ${res.filename}`);
      } else if (res.mode === 'shared') {
        setShareNote(`Shared ${res.filename}`);
      }
    } catch (err) {
      setError(err.message || 'Could not create PDF.');
    } finally {
      setSharingPdf(false);
    }
  }

  return (
    <div className="bookings-compact-page receipt-compact-page">
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Parcel Receipt</h1>
          <p className="page-subtitle">
            Compact waybill slip with scannable QR code, PDF share, and WhatsApp dispatch.
          </p>
        </div>
      </div>

      {/* Compact Lookup Bar */}
      <div className="card bookings-filter-card receipt-lookup-card no-print">
        <div className="receipt-lookup-row">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadParcel(lookupNo);
            }}
            className="receipt-find-form"
          >
            <div className="bookings-search-box" style={{ maxWidth: 'none' }}>
              <Search size={13} className="bookings-search-icon" />
              <input
                className="input bookings-search-input"
                placeholder="Parcel No (e.g., P001)"
                value={lookupNo}
                onChange={(e) => setLookupNo(e.target.value)}
              />
            </div>
            <SubmitTruckButton type="submit" className="btn btn-primary btn-sm" loading={loading} loadingLabel="Finding...">
              Find
            </SubmitTruckButton>
          </form>

          {recentParcels.length > 0 && (
            <select
              className="select bookings-mini-select receipt-recent-select"
              aria-label="Select recent parcel"
              value={parcel?.parcelNo || ''}
              onChange={(e) => loadParcel(e.target.value)}
            >
              <option value="" disabled>
                Recent parcel...
              </option>
              {recentParcels.map((p) => (
                <option key={p.parcelNo} value={p.parcelNo}>
                  {p.parcelNo} — {p.shopName} ({p.area})
                </option>
              ))}
            </select>
          )}

          <div className="receipt-phone-box">
            <Phone size={12} className="bookings-search-icon" />
            <input
              className="input bookings-search-input"
              type="tel"
              maxLength={10}
              placeholder="10-digit WhatsApp no"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error no-print" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="card no-print" style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <TruckLoader compact label="Loading parcel receipt..." />
        </div>
      )}

      {parcel && (
        <div className="waybill-card waybill-compact">
          {/* Sleek Navy + Orange Header */}
          <div className="waybill-banner">
            <div>
              <div className="waybill-kicker">AMMU PARCEL SERVICE • WAYBILL</div>
              <h2 className="waybill-brand">Parcel Booking Receipt</h2>
              <div className="waybill-date tabular">
                Booked: {formatBookedDateTime(parcel.bookedDate)}
                {parcel.deliveredDate ? `  •  Delivered: ${formatShortDate(parcel.deliveredDate)}` : ''}
              </div>
            </div>
            <div className="waybill-id-box">
              <div className="waybill-parcel-no tabular">{parcel.parcelNo}</div>
              <StatusBadge status={parcel.status} />
            </div>
          </div>

          <div className="waybill-body">
            <TrackingProgress
              status={parcel.status}
              bookedDate={formatBookedDateTime(parcel.bookedDate)}
              deliveredDate={parcel.deliveredDate ? formatShortDate(parcel.deliveredDate) : ''}
              deliveryBoy={parcel.deliveryBoy}
              area={parcel.area}
            />

            {/* Compact Parties Row */}
            <div className="waybill-parties">
              <div className="waybill-party-box">
                <div className="waybill-party-head">
                  <Store size={12} color="#F97316" />
                  <span>FROM (PICKUP)</span>
                </div>
                <div className="waybill-party-name">{parcel.shopName}</div>
                <div className="waybill-party-meta">
                  Booked By: <strong>{parcel.bookedBy || parcel.broughtBy || 'Shop'}</strong> •{' '}
                  <span className="tabular">{parcel.senderPhone || '—'}</span>
                </div>
              </div>

              <div className="waybill-party-box">
                <div className="waybill-party-head">
                  <MapPin size={12} color="#F97316" />
                  <span>TO (DELIVERY)</span>
                </div>
                <div className="waybill-party-name">
                  {parcel.deliveryShop || parcel.area}
                </div>
                <div className="waybill-party-meta">
                  {parcel.receiverAddr} • <strong>{parcel.area}</strong>
                </div>
              </div>
            </div>

            {/* Compact Metrics Strip */}
            <div className="waybill-metrics">
              <div className="waybill-metric-cell">
                <span className="waybill-metric-label">
                  <Package size={11} /> Boxes
                </span>
                <strong className="waybill-metric-value tabular">{parcel.boxCount}</strong>
              </div>

              <div className="waybill-metric-cell">
                <span className="waybill-metric-label">
                  <Truck size={11} /> Assigned Staff
                </span>
                <strong className="waybill-metric-value">{parcel.assignedStaff || parcel.deliveryBoy || 'Unassigned'}</strong>
              </div>

              <div className="waybill-metric-cell">
                <span className="waybill-metric-label">Payment</span>
                <div>
                  <span className={`badge badge-${parcel.paymentType}`}>{parcel.paymentType}</span>{' '}
                  <strong style={{ fontSize: '11.5px' }}>
                    {parcel.paymentMode || (parcel.paymentType === 'ACCOUNT' ? 'Pending' : 'Due')}
                  </strong>
                </div>
              </div>

              <div className="waybill-metric-cell waybill-amount-cell">
                <span className="waybill-metric-label" style={{ color: '#FFF1E8' }}>
                  Total Freight
                </span>
                <strong className="waybill-amount-val tabular">
                  ₹{Number(parcel.amount).toFixed(2)}
                </strong>
              </div>
            </div>

            {parcel.photoUrl && (
              <div className="waybill-photo-wrap">
                <img
                  src={photoFullUrl(parcel.photoUrl)}
                  alt={`Box ${parcel.parcelNo}`}
                  className="waybill-photo"
                />
              </div>
            )}

            {/* Footer Scannable QR Code & Actions */}
            <div className="waybill-footer">
              <div className="waybill-qr-wrap">
                <ParcelQrCode parcel={parcel} size={64} />
                <div className="waybill-qr-meta">
                  <div className="waybill-qr-tag">
                    <QrCode size={11} color="#F97316" />
                    <span className="tabular">{parcel.parcelNo}</span>
                  </div>
                  <div className="waybill-qr-hint">Scan QR for receipt info</div>
                </div>
              </div>

              <div className="no-print receipt-action-stack">
                <div className="receipt-action-row">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                    <Printer size={13} />
                    Print
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={sharingPdf}
                    onClick={handleSharePdf}
                  >
                    <Share2 size={13} />
                    {sharingPdf ? 'PDF...' : 'Share PDF'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-whatsapp btn-sm btn-cta-animated"
                    onClick={handleSendWhatsApp}
                  >
                    <MessageCircle size={13} />
                    Send on WhatsApp
                  </button>
                </div>
                {shareNote && (
                  <div className="receipt-share-note">{shareNote}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {phonePromptParcel && (
        <PhonePromptModal
          parcel={phonePromptParcel}
          onClose={() => setPhonePromptParcel(null)}
          onSaved={(updated) => {
            setParcel(updated);
            setWhatsappPhone(updated.senderPhone || '');
            setRecentParcels((prev) =>
              prev.map((row) => (row.parcelNo === updated.parcelNo ? updated : row))
            );
            setPhonePromptParcel(null);
            window.open(buildWhatsAppUrl(updated, updated.senderPhone), '_blank', 'noopener,noreferrer');
          }}
        />
      )}
    </div>
  );
}
