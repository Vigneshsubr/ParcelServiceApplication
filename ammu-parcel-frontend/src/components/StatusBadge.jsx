import { CheckCircle2, MapPin, Package, PackageCheck, RotateCcw, Truck, XCircle } from 'lucide-react';

const STATUS_META = {
  BOOKED: { label: 'BOOKED', icon: Package },
  PICKED_UP: { label: 'PICKED UP', icon: PackageCheck },
  IN_TRANSIT: { label: 'IN TRANSIT', icon: MapPin },
  OUT: { label: 'OUT', icon: Truck },
  DELIVERED: { label: 'DELIVERED', icon: CheckCircle2 },
  FAILED: { label: 'FAILED', icon: XCircle },
  RETURNED: { label: 'RETURNED', icon: RotateCcw },
  CANCELLED: { label: 'CANCELLED', icon: XCircle },
  FULLY_COLLECTED: { label: 'FULLY COLLECTED', icon: CheckCircle2 },
  PARTIALLY_COLLECTED: { label: 'PARTIALLY COLLECTED', icon: Package },
  NOT_COLLECTED: { label: 'NOT COLLECTED', icon: XCircle },
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: String(status || '').replace('_', ' '), icon: Package };
  const Icon = meta.icon;
  return (
    <span className={`badge badge-${status}`}>
      <Icon size={11} style={{ marginRight: '4px', flexShrink: 0 }} />
      {meta.label}
    </span>
  );
}
