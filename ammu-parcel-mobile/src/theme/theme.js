/**
 * Stitch Mobile Design System tokens for Ammu Parcel Delivery App.
 * Used strictly for Android Mobile (Expo React Native).
 */
export const COLORS = {
  // Exact Stitch Design Tokens
  primary: '#F97316',
  onPrimary: '#172554',
  primaryText: '#B44B00',
  primaryContainer: '#FFEDE6',
  onPrimaryContainer: '#783200',
  secondary: '#172554',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#EDF0FF',
  onSecondaryContainer: '#1D3052',
  background: '#F8FAFC',
  onBackground: '#172554',
  surface: '#FFFFFF',
  onSurface: '#172554',
  surfaceVariant: '#EDF0FF',
  onSurfaceVariant: '#505F76',
  outline: '#68788F',
  outlineVariant: '#E2E8F0',
  success: '#00885D',
  successContainer: '#BEFFDB',
  onSuccessContainer: '#003824',
  warning: '#A76A00',
  warningContainer: '#FFEEDE',
  onWarningContainer: '#472A00',
  error: '#BA1A1A',
  errorContainer: '#FFEDEA',
  onErrorContainer: '#690005',

  // Backward-compatible aliases for shared components
  navyDeep: '#10213A',
  navyPrimary: '#172554',
  navySoft: '#1D3052',
  orangePrimary: '#F97316',
  orangeHover: '#EA580C',
  orangeLight: '#FFEDE6',
  bgMain: '#F8FAFC',
  cardBg: '#FFFFFF',
  inputBg: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#172554',
  textSecondary: '#505F76',
  textMuted: '#68788F',
  white: '#FFFFFF',
  bookedBg: '#EDF0FF',
  bookedText: '#1D3052',
  pickedBg: '#EDE9FE',
  pickedText: '#6D28D9',
  transitBg: '#FFEDE6',
  transitText: '#783200',
  outBg: '#FFEEDE',
  outText: '#472A00',
  deliveredBg: '#BEFFDB',
  deliveredText: '#003824',
  pendingBg: '#FFEEDE',
  pendingText: '#472A00',
  returnedBg: '#FFEDEA',
  returnedText: '#690005',
  whatsapp: '#16A34A',
  danger: '#BA1A1A',
  dangerBg: '#FFEDEA',
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const STATUS_COLORS = {
  BOOKED: { bg: '#EDF0FF', text: '#1D3052', label: 'Booked' },
  PICKED_UP: { bg: '#EDE9FE', text: '#6D28D9', label: 'Picked Up' },
  IN_TRANSIT: { bg: '#FFEDE6', text: '#783200', label: 'In Transit' },
  OUT: { bg: '#FFEEDE', text: '#472A00', label: 'Out for Delivery' },
  DELIVERED: { bg: '#BEFFDB', text: '#003824', label: 'Delivered' },
  FAILED: { bg: '#FFEDEA', text: '#690005', label: 'Failed' },
  RETURN_REQUESTED: { bg: '#FFEEDE', text: '#783200', label: 'Return Req' },
  RETURN_APPROVED: { bg: '#DBEAFE', text: '#1D3052', label: 'Return Approved' },
  RETURN_REJECTED: { bg: '#FFEDEA', text: '#BA1A1A', label: 'Return Rejected' },
  RETURN_IN_TRANSIT: { bg: '#EDE9FE', text: '#6D28D9', label: 'Return Transit' },
  RETURNED_TO_SENDER: { bg: '#E2E8F0', text: '#172554', label: 'Returned Sender' },
  RETURNED: { bg: '#FFEDEA', text: '#690005', label: 'Returned' },
  CANCELLED: { bg: '#FFEDEA', text: '#690005', label: 'Cancelled' },
  FULLY_COLLECTED: { bg: '#BEFFDB', text: '#003824', label: 'Fully Collected' },
  PARTIALLY_COLLECTED: { bg: '#FFEEDE', text: '#472A00', label: 'Partially Collected' },
  NOT_COLLECTED: { bg: '#FFEDEA', text: '#690005', label: 'Not Collected' },
};

export const PAYMENT_COLORS = {
  PAID: { bg: '#BEFFDB', text: '#003824', label: 'Paid' },
  TOPAY: { bg: '#FFEEDE', text: '#472A00', label: 'To Pay' },
  PARTIALLY_PAID: { bg: '#FFEDE6', text: '#783200', label: 'Partial' },
  ACCOUNT: { bg: '#EDF0FF', text: '#1D3052', label: 'Account' },
  REFUNDED: { bg: '#FFEDEA', text: '#690005', label: 'Refunded' },
};

export const AREA_OPTIONS = [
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

export const STAFF_OPTIONS = ['Ravi', 'Suresh', 'Karthik', 'Mani'];

export const SHADOWS = {
  card: {
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
};

export const CARD_BASE = {
  backgroundColor: '#FFFFFF',
  borderRadius: 16,
  borderWidth: 1,
  borderColor: '#E2E8F0',
  padding: 14,
  ...SHADOWS.card,
};

export function offsetIsoDate(offsetDays = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
