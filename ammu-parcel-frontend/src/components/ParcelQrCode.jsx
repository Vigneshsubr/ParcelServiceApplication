import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { buildWhatsAppReceiptText } from '../utils/parcelReceipt';

/**
 * Renders a crisp scannable QR code encoding the parcel's receipt details.
 */
export default function ParcelQrCode({ parcel, size = 66 }) {
  const [qrState, setQrState] = useState({ payload: '', url: '' });
  const payload = parcel ? buildWhatsAppReceiptText(parcel) : '';

  useEffect(() => {
    let active = true;
    if (!payload) {
      return undefined;
    }
    QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#172B4D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrState({ payload, url });
      })
      .catch(() => {
        if (active) setQrState({ payload, url: '' });
      });

    return () => {
      active = false;
    };
  }, [payload, size]);

  const dataUrl = payload && qrState.payload === payload ? qrState.url : '';

  if (!dataUrl) {
    return (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          background: '#FFFFFF',
          borderRadius: '6px',
          border: '1px solid #E2E8F0',
        }}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for ${parcel?.parcelNo || 'parcel'}`}
      width={size}
      height={size}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        display: 'block',
        borderRadius: '6px',
        background: '#FFFFFF',
      }}
    />
  );
}
