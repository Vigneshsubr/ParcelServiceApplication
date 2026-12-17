import { CheckCircle2, MapPin, Package, RotateCcw, Truck } from 'lucide-react';

export default function TrackingProgress({ status, bookedDate, deliveredDate, deliveryBoy, area }) {
  const isReturned = status === 'RETURNED';
  const stepIndex =
    status === 'DELIVERED' || isReturned ? 2 : status === 'OUT' ? 1 : 0;
  const fillPct = stepIndex === 0 ? '14%' : stepIndex === 1 ? '56%' : '100%';

  const steps = [
    { key: 'BOOKED', label: 'Parcel Booked', sub: bookedDate || 'Received', icon: Package },
    {
      key: 'OUT',
      label: 'Out for Delivery',
      sub: deliveryBoy ? `Rider: ${deliveryBoy}` : 'Dispatch queue',
      icon: Truck,
    },
    {
      key: isReturned ? 'RETURNED' : 'DELIVERED',
      label: isReturned ? 'Returned' : 'Delivered',
      sub: deliveredDate || (isReturned ? 'Returned to shop' : area || 'Destination'),
      icon: isReturned ? RotateCcw : CheckCircle2,
    },
  ];

  return (
    <div className="tracking-progress-card">
      <div className="tracking-progress-head">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'var(--navy-primary)', fontSize: '12.5px' }}>
          <MapPin size={14} color="#F97316" />
          Live Parcel Tracking Progress
        </span>
        <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{area}</span>
      </div>

      <div className="tracking-bar-track">
        <div
          className={`tracking-bar-fill ${isReturned ? 'returned' : ''}`}
          style={{ width: fillPct }}
        />
      </div>

      <div className="tracking-steps-grid">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const active = idx <= stepIndex;
          const returnedNode = idx === 2 && isReturned;
          return (
            <div key={step.key} className={`tracking-step-node ${active ? 'active' : ''} ${returnedNode ? 'returned' : ''}`}>
              <div className="tracking-step-icon">
                <Icon size={14} />
              </div>
              <div>
                <div className="tracking-step-title">{step.label}</div>
                <div className="tracking-step-sub">{step.sub}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
