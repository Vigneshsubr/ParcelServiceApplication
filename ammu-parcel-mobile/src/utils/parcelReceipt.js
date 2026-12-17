import { Linking, Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import QRCode from 'qrcode';

export function extractTenDigitPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return /^\d{10}$/.test(digits) ? digits : null;
}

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

export function formatShortDate(raw) {
  if (!raw) return '—';
  const match = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(raw);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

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

export function buildWhatsAppUrl(parcel, phoneOverride) {
  const tenDigits = extractTenDigitPhone(phoneOverride ?? parcel?.senderPhone);
  const encoded = encodeURIComponent(buildWhatsAppReceiptText(parcel));
  if (tenDigits) {
    return `https://wa.me/91${tenDigits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export async function openWhatsAppForParcel(parcel, phoneOverride) {
  const url = buildWhatsAppUrl(parcel, phoneOverride);
  await Linking.openURL(url);
}

export function getQrMatrix(text) {
  if (!text) return null;
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const rows = [];
    for (let r = 0; r < size; r += 1) {
      const row = [];
      for (let c = 0; c < size; c += 1) {
        row.push(Boolean(data[r * size + c]));
      }
      rows.push(row);
    }
    return { size, rows };
  } catch {
    return null;
  }
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildQrSvgHtml(text, px = 86) {
  const matrix = getQrMatrix(text);
  if (!matrix) return '';
  const { size, rows } = matrix;
  const rects = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (rows[r][c]) {
        rects.push(`<rect x="${c + 1}" y="${r + 1}" width="1" height="1" fill="#172B4D"/>`);
      }
    }
  }
  const viewSize = size + 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges"><rect width="${viewSize}" height="${viewSize}" fill="#FFFFFF"/>${rects.join('')}</svg>`;
}

export function buildSingleReceiptHtml(parcel) {
  const qrSvg = buildQrSvgHtml(buildWhatsAppReceiptText(parcel), 88);
  const paymentText = parcel.paymentMode
    ? `${parcel.paymentType} (${parcel.paymentMode})`
    : parcel.paymentType === 'ACCOUNT'
      ? 'ACCOUNT (Pending)'
      : `${parcel.paymentType} (Due)`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { font-family: sans-serif; color: #172B4D; margin: 20px; }
  .card { border: 1.5px solid #CBD5E1; border-radius: 12px; overflow: hidden; max-width: 620px; margin: 0 auto; }
  .banner { background: #172B4D; color: #FFFFFF; padding: 14px 18px; border-bottom: 3px solid #F97316; display: flex; justify-content: space-between; align-items: center; }
  .kicker { font-size: 10px; color: #FED7AA; font-weight: 700; letter-spacing: 1px; }
  .title { font-size: 18px; font-weight: 800; margin: 2px 0; }
  .date { font-size: 11px; color: #CBD5E1; }
  .pno { background: #FFFFFF; color: #172B4D; padding: 6px 12px; border-radius: 8px; font-size: 17px; font-weight: 800; }
  .body { padding: 16px; }
  .grid { display: flex; gap: 12px; margin-bottom: 12px; }
  .box { flex: 1; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; }
  .label { font-size: 10px; font-weight: 700; color: #EA580C; margin-bottom: 4px; }
  .val { font-size: 13px; font-weight: 700; margin-bottom: 3px; }
  .meta { font-size: 11px; color: #64748B; }
  .metrics { display: flex; gap: 8px; margin-bottom: 12px; }
  .mcell { flex: 1; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; }
  .mlbl { font-size: 10px; color: #64748B; font-weight: 700; }
  .mval { font-size: 13px; font-weight: 800; margin-top: 2px; }
  .amt { background: #F97316; color: #FFFFFF; border-color: #EA580C; }
  .foot { border-top: 1.5px dashed #CBD5E1; padding-top: 12px; display: flex; justify-content: space-between; align-items: center; }
</style>
</head>
<body>
  <div class="card">
    <div class="banner">
      <div>
        <div class="kicker">AMMU PARCEL SERVICE • WAYBILL</div>
        <div class="title">Parcel Booking Receipt</div>
        <div class="date">Booked: ${escapeHtml(formatBookedDateTime(parcel.bookedDate))}</div>
      </div>
      <div class="pno">${escapeHtml(parcel.parcelNo)}</div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box">
          <div class="label">FROM (PICKUP)</div>
          <div class="val">${escapeHtml(parcel.shopName)}</div>
          <div class="meta">By: ${escapeHtml(parcel.broughtBy || 'Shop')} • ${escapeHtml(parcel.senderPhone || '—')}</div>
        </div>
        <div class="box">
          <div class="label">TO (DELIVERY)</div>
          <div class="val">${escapeHtml(parcel.deliveryShop || parcel.area)}</div>
          <div class="meta">${escapeHtml(parcel.receiverAddr)} • ${escapeHtml(parcel.area)}</div>
        </div>
      </div>
      <div class="metrics">
        <div class="mcell"><div class="mlbl">BOXES</div><div class="mval">${escapeHtml(parcel.boxCount ?? 1)}</div></div>
        <div class="mcell"><div class="mlbl">STAFF</div><div class="mval">${escapeHtml(parcel.deliveryBoy || 'Unassigned')}</div></div>
        <div class="mcell"><div class="mlbl">PAYMENT</div><div class="mval">${escapeHtml(paymentText)}</div></div>
        <div class="mcell amt"><div class="mlbl" style="color:#FFF1E8;">TOTAL FREIGHT</div><div class="mval">₹${Number(parcel.amount || 0).toFixed(2)}</div></div>
      </div>
      <div class="foot">
        <div style="font-size:11px;color:#64748B;">Status: <strong>${escapeHtml(parcel.status)}</strong><br/>Thank you for shipping with AMMU PARCEL SERVICE</div>
        <div style="border:1px solid #E2E8F0;padding:4px;border-radius:6px;">${qrSvg}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildBulkReceiptsHtml(parcels) {
  const cards = (parcels || []).map((p) => {
    const qrSvg = buildQrSvgHtml(buildWhatsAppReceiptText(p), 58);
    return `<div style="border:1.5px solid #172B4D;border-radius:8px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;background:#fff;page-break-inside:avoid;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px dashed #cbd5e1;padding-bottom:6px;margin-bottom:6px;">
        <div><strong style="font-size:11px;color:#172B4D;">AMMU PARCEL SERVICE</strong><div style="font-size:10px;color:#64748B;">${escapeHtml(formatBookedDateTime(p.bookedDate))}</div></div>
        <div style="text-align:right;"><strong style="font-size:14px;color:#F97316;">${escapeHtml(p.parcelNo)}</strong><div style="font-size:10px;font-weight:700;">${escapeHtml(p.status)}</div></div>
      </div>
      <div style="font-size:11px;line-height:1.45;">
        <div><strong>Shop:</strong> ${escapeHtml(p.shopName)}</div>
        <div><strong>To:</strong> ${escapeHtml(p.receiverAddr)}, ${escapeHtml(p.area)}</div>
        <div><strong>Boxes:</strong> ${escapeHtml(p.boxCount)} | <strong>Staff:</strong> ${escapeHtml(p.deliveryBoy || 'Unassigned')}</div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e2e8f0;padding-top:6px;margin-top:6px;">
        <div><span style="font-size:10px;font-weight:700;">${escapeHtml(p.paymentType)}${p.paymentMode ? ` (${escapeHtml(p.paymentMode)})` : ''}</span><br/><strong style="font-size:14px;">₹${Number(p.amount || 0).toFixed(2)}</strong></div>
        <div>${qrSvg}</div>
      </div>
    </div>`;
  });

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
    body { font-family: sans-serif; margin: 14px; color: #172B4D; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  </style></head><body><div class="grid">${cards.join('')}</div></body></html>`;
}

export function buildRouteSheetHtml(sheet, date) {
  const stopBlocks = (sheet?.stops || [])
    .map(
      (stop) => `
      <div style="margin-bottom:14px;border:1px solid #CBD5E1;border-radius:8px;overflow:hidden;">
        <div style="background:#F8FAFC;padding:8px 12px;border-bottom:1px solid #E2E8F0;font-weight:700;font-size:13px;">
          #${stop.stopOrder} ${escapeHtml(stop.areaName)} (${stop.parcels?.length || 0} parcels)
        </div>
        ${
          !stop.parcels?.length
            ? '<div style="padding:10px 12px;font-size:12px;color:#64748B;">No parcels assigned to this stop.</div>'
            : `<table style="width:100%;border-collapse:collapse;font-size:11.5px;">
                <thead><tr style="background:#F1F5F9;text-align:left;"><th style="padding:6px 10px;">No</th><th style="padding:6px 10px;">Shop</th><th style="padding:6px 10px;">Address</th><th style="padding:6px 10px;">Boxes</th><th style="padding:6px 10px;">Amount</th><th style="padding:6px 10px;">Payment</th></tr></thead>
                <tbody>${stop.parcels
                  .map(
                    (p) =>
                      `<tr style="border-top:1px solid #E2E8F0;"><td style="padding:6px 10px;font-weight:700;">${escapeHtml(p.parcelNo)}</td><td style="padding:6px 10px;">${escapeHtml(p.shopName)}</td><td style="padding:6px 10px;">${escapeHtml(p.receiverAddr)}</td><td style="padding:6px 10px;">${escapeHtml(p.boxCount)}</td><td style="padding:6px 10px;font-weight:700;">₹${Number(p.amount || 0).toFixed(2)}</td><td style="padding:6px 10px;">${escapeHtml(p.paymentType)}</td></tr>`
                  )
                  .join('')}</tbody>
              </table>`
        }
      </div>`
    )
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body style="font-family:sans-serif;margin:16px;color:#172B4D;">
    <div style="border-bottom:3px solid #F97316;padding-bottom:10px;margin-bottom:14px;">
      <div style="font-size:11px;font-weight:700;color:#EA580C;">AMMU PARCEL SERVICE • ROUTE DISPATCH SHEET</div>
      <h2 style="margin:2px 0;">${escapeHtml(sheet?.route?.name || 'Route')} (${escapeHtml(date || 'Pending')})</h2>
      <div style="font-size:12px;color:#64748B;">Driver: ${escapeHtml(sheet?.route?.driverName || '—')} | Vehicle: ${escapeHtml(sheet?.route?.vehicleNo || '—')} | Parcels: ${sheet?.totalParcels || 0} | Freight: ₹${Number(sheet?.totalAmount || 0).toFixed(2)}</div>
    </div>
    ${stopBlocks}
  </body></html>`;
}

export async function printHtmlDocument(html) {
  await Print.printAsync({ html });
}

export async function shareHtmlAsPdf(html, title = 'AMMU Parcel Receipt') {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return { mode: 'printed' };
  }
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: title,
      UTI: 'com.adobe.pdf',
    });
    return { mode: 'shared', uri };
  }
  await Print.printAsync({ html });
  return { mode: 'printed', uri };
}
