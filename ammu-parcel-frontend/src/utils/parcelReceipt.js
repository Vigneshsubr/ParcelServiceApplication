import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

/**
 * Extracts an exact 10-digit mobile number if valid, otherwise null.
 */
export function extractTenDigitPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return /^\d{10}$/.test(digits) ? digits : null;
}

/**
 * Parses backend LocalDateTime (ISO string / array) or legacy LocalDate string.
 */
function parseBookedParts(raw) {
  if (!raw) return null;

  if (Array.isArray(raw) && raw.length >= 3) {
    return {
      year: Number(raw[0]),
      month: Number(raw[1]),
      day: Number(raw[2]),
      hour: Number(raw[3] || 0),
      minute: Number(raw[4] || 0),
      second: Number(raw[5] || 0),
      hasTime: raw.length >= 5,
    };
  }

  const str = String(raw).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return null;

  const hasTime = match[4] !== undefined && match[5] !== undefined;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4] || 0),
    minute: Number(match[5] || 0),
    second: Number(match[6] || 0),
    hasTime,
  };
}

/**
 * Formats bookedDate as "dd/mm/yyyy, hh:mm am/pm", or "dd/mm/yyyy" only
 * when legacy records have time 00:00 (or no time component).
 */
export function formatBookedDateTime(raw) {
  const parts = parseBookedParts(raw);
  if (!parts) return raw ? String(raw) : '—';

  const dd = String(parts.day).padStart(2, '0');
  const mm = String(parts.month).padStart(2, '0');
  const yyyy = String(parts.year);
  const dateOnly = `${dd}/${mm}/${yyyy}`;

  if (!parts.hasTime || (parts.hour === 0 && parts.minute === 0 && parts.second === 0)) {
    return dateOnly;
  }

  const period = parts.hour >= 12 ? 'pm' : 'am';
  const hour12 = parts.hour % 12 || 12;
  const hh = String(hour12).padStart(2, '0');
  const min = String(parts.minute).padStart(2, '0');
  return `${dateOnly}, ${hh}:${min} ${period}`;
}

/**
 * Formats YYYY-MM-DD dates cleanly as dd/mm/yyyy for display.
 */
export function formatShortDate(raw) {
  if (!raw) return '—';
  const match = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(raw);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Builds the UTF-8 WhatsApp receipt message with line breaks, ₹ symbol, and Tamil-safe shop text.
 */
export function buildWhatsAppReceiptText(parcel) {
  if (!parcel) return '';

  const deliveryAndArea = parcel.deliveryShop
    ? `${parcel.deliveryShop}, ${parcel.area}`
    : parcel.area;

  const paymentSummary = parcel.paymentMode
    ? `${parcel.paymentType} (${parcel.paymentMode})`
    : parcel.paymentType;

  return [
    '*AMMU PARCEL SERVICE - RECEIPT*',
    `Parcel No: *${parcel.parcelNo}*`,
    `Booked: ${formatBookedDateTime(parcel.bookedDate)}`,
    `Pickup Shop: ${parcel.shopName}`,
    `Delivery & Area: ${deliveryAndArea}`,
    `Boxes: ${parcel.boxCount ?? 1}`,
    `Amount: ₹${Number(parcel.amount || 0).toFixed(2)}`,
    `Payment: ${paymentSummary}`,
  ].join('\n');
}

/**
 * Builds https://wa.me/91{senderPhone}?text={encoded receipt}.
 */
export function buildWhatsAppUrl(parcel, phoneOverride) {
  const tenDigits = extractTenDigitPhone(phoneOverride ?? parcel?.senderPhone);
  const encoded = encodeURIComponent(buildWhatsAppReceiptText(parcel));
  if (tenDigits) {
    return `https://wa.me/91${tenDigits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

/**
 * Draws crisp receipt graphics via browser Canvas so ₹, Tamil Unicode, and real QR code render accurately inside PDF.
 */
async function renderReceiptToCanvas(parcel) {
  const width = 794;
  const height = 1040;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const fontStack = 'Inter, "Segoe UI", "Nirmala UI", "Latha", system-ui, sans-serif';

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Header Banner (Navy + Orange bottom border)
  ctx.fillStyle = '#172B4D';
  ctx.fillRect(0, 0, width, 152);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(0, 152, width, 6);

  ctx.fillStyle = '#FED7AA';
  ctx.font = `700 16px ${fontStack}`;
  ctx.fillText('AMMU PARCEL SERVICE • OFFICIAL RECEIPT', 44, 52);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 32px ${fontStack}`;
  ctx.fillText('Parcel Booking Slip', 44, 96);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 17px ${fontStack}`;
  ctx.fillText(`Booked: ${formatBookedDateTime(parcel.bookedDate)}`, 44, 130);

  // Parcel No pill on right
  ctx.fillStyle = '#243B5A';
  ctx.fillRect(width - 210, 40, 166, 74);
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 2;
  ctx.strokeRect(width - 210, 40, 166, 74);

  ctx.fillStyle = '#FDBA74';
  ctx.font = `700 13px ${fontStack}`;
  ctx.fillText('PARCEL NO', width - 190, 66);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 30px ${fontStack}`;
  ctx.fillText(parcel.parcelNo || '', width - 190, 100);

  // Parties Cards
  const drawBox = (x, y, w, h, fill = '#F8FAFC', border = '#E2E8F0') => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  };

  drawBox(44, 194, 340, 190);
  drawBox(410, 194, 340, 190);

  ctx.fillStyle = '#EA580C';
  ctx.font = `700 14px ${fontStack}`;
  ctx.fillText('FROM (PICKUP SHOP)', 64, 226);

  ctx.fillStyle = '#172B4D';
  ctx.font = `700 22px ${fontStack}`;
  ctx.fillText(String(parcel.shopName || '—').slice(0, 26), 64, 262);

  ctx.fillStyle = '#475569';
  ctx.font = `500 16px ${fontStack}`;
  ctx.fillText(`Brought By: ${parcel.broughtBy || 'Shop'}`, 64, 304);
  ctx.fillText(`Sender Mobile: ${parcel.senderPhone || '—'}`, 64, 336);

  ctx.fillStyle = '#EA580C';
  ctx.font = `700 14px ${fontStack}`;
  ctx.fillText('TO (DELIVERY & AREA)', 430, 226);

  ctx.fillStyle = '#172B4D';
  ctx.font = `700 22px ${fontStack}`;
  ctx.fillText(String(parcel.deliveryShop || parcel.area || '—').slice(0, 26), 430, 262);

  ctx.fillStyle = '#475569';
  ctx.font = `500 16px ${fontStack}`;
  ctx.fillText(String(parcel.receiverAddr || '—').slice(0, 34), 430, 304);
  ctx.fillText(`Area: ${parcel.area || '—'}`, 430, 336);

  // Metrics Row
  drawBox(44, 412, 165, 118);
  drawBox(224, 412, 165, 118);
  drawBox(404, 412, 165, 118);
  drawBox(584, 412, 166, 118, '#172B4D', '#172B4D');

  const drawMetric = (x, label, val, valColor = '#172B4D', labelColor = '#64748B') => {
    ctx.fillStyle = labelColor;
    ctx.font = `700 13px ${fontStack}`;
    ctx.fillText(label, x + 16, 444);
    ctx.fillStyle = valColor;
    ctx.font = `800 22px ${fontStack}`;
    ctx.fillText(String(val), x + 16, 488);
  };

  drawMetric(44, 'BOXES', parcel.boxCount ?? 1);
  drawMetric(224, 'PAYMENT', parcel.paymentType || '—');
  drawMetric(404, 'STATUS', parcel.status || 'BOOKED');
  drawMetric(
    584,
    'TOTAL FREIGHT',
    `₹${Number(parcel.amount || 0).toFixed(2)}`,
    '#FB923C',
    '#CBD5E1'
  );

  // Summary Details Section
  drawBox(44, 560, 706, 260, '#FFFFFF', '#E2E8F0');
  const detailRows = [
    ['Parcel Number', parcel.parcelNo || '—'],
    ['Booked Date & Time', formatBookedDateTime(parcel.bookedDate)],
    ['Pickup Shop', parcel.shopName || '—'],
    [
      'Delivery Shop & Area',
      parcel.deliveryShop ? `${parcel.deliveryShop} (${parcel.area})` : parcel.area || '—',
    ],
    ['Receiver Address', parcel.receiverAddr || '—'],
    [
      'Payment Status',
      parcel.paymentMode ? `${parcel.paymentType} (${parcel.paymentMode})` : parcel.paymentType,
    ],
    ['Assigned Staff', parcel.deliveryBoy || 'Unassigned'],
  ];

  detailRows.forEach(([label, val], idx) => {
    const y = 602 + idx * 32;
    ctx.fillStyle = '#64748B';
    ctx.font = `600 15px ${fontStack}`;
    ctx.fillText(label, 66, y);

    ctx.fillStyle = '#172B4D';
    ctx.font = `700 15px ${fontStack}`;
    ctx.fillText(String(val).slice(0, 48), 270, y);

    if (idx < detailRows.length - 1) {
      ctx.strokeStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(64, y + 10);
      ctx.lineTo(730, y + 10);
      ctx.stroke();
    }
  });

  // Footer & Real Scannable QR Code
  ctx.fillStyle = '#64748B';
  ctx.font = `500 14px ${fontStack}`;
  ctx.fillText('Thank you for shipping with AMMU PARCEL SERVICE', 44, 950);
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 12.5px ${fontStack}`;
  ctx.fillText('Scan QR code to view parcel receipt details', 44, 974);

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, buildWhatsAppReceiptText(parcel), {
    width: 112,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#172B4D',
      light: '#FFFFFF',
    },
  });
  drawBox(width - 166, 874, 122, 122, '#FFFFFF', '#CBD5E1');
  ctx.drawImage(qrCanvas, width - 161, 879, 112, 112);

  return canvas;
}

/**
 * Generates a PDF Blob for the parcel receipt.
 */
export async function createReceiptPdfBlob(parcel) {
  const canvas = await renderReceiptToCanvas(parcel);
  const imgData = canvas.toDataURL('image/jpeg', 0.94);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH);
  return pdf.output('blob');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Shares the parcel receipt PDF via navigator.share when supported, or falls back to downloading.
 */
export async function shareOrDownloadReceiptPdf(parcel) {
  if (!parcel) return { mode: 'none' };
  const blob = await createReceiptPdfBlob(parcel);
  const filename = `${parcel.parcelNo || 'parcel'}-receipt.pdf`;
  const file = new File([blob], filename, { type: 'application/pdf' });

  const canUseWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] });

  if (canUseWebShare) {
    try {
      await navigator.share({
        title: `${parcel.parcelNo} - AMMU Parcel Receipt`,
        text: buildWhatsAppReceiptText(parcel),
        files: [file],
      });
      return { mode: 'shared', filename };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { mode: 'cancelled', filename };
      }
      // Fall back to direct PDF download if OS share rejects files
    }
  }

  downloadBlob(blob, filename);
  return { mode: 'downloaded', filename };
}
