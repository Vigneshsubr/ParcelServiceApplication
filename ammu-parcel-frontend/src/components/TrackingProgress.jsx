import { CheckCircle2, MapPin, Package, RotateCcw, Truck } from 'lucide-react';

export default function TrackingProgress({ status, bookedDate, deliveredDate, deliveryBoy, area }) {
  const isReturnFlow =
    status === 'RETURNED' ||
    status === 'RETURN_REQUESTED' ||
    status === 'RETURN_APPROVED' ||
    status === 'RETURN_REJECTED' ||
    status === 'RETURN_IN_TRANSIT' ||
    status === 'RETURNED_TO_SENDER';
  const isFailed = status === 'FAILED' || status === 'RETURN_REJECTED';
  const isComplete =
    status === 'DELIVERED' || status === 'RETURNED' || status === 'RETURNED_TO_SENDER';
  const stepIndex = isComplete ? 2 : isFailed || isReturnFlow ? 1 : 0;
  const fillPct = stepIndex === 0 ? '28%' : stepIndex === 1 ? '64%' : '100%';

  const steps = [
    { key: 'BOOKED', label: 'Booked', sub: bookedDate || 'Received', icon: Package },
    {
      key: 'DISPATCH',
      label: isFailed ? 'Delivery Failed' : isReturnFlow ? status.replace(/_/g, ' ') : 'Assigned & Dispatch',
      sub: deliveryBoy ? `Assigned Staff: ${deliveryBoy}` : 'Pending assignment',
      icon: Truck,
    },
    {
      key: isReturnFlow ? 'RETURNED' : 'DELIVERED',
      label: status === 'RETURNED_TO_SENDER' ? 'Returned to Sender' : isReturnFlow ? 'Return Outcome' : 'Delivered',
      sub: deliveredDate || (isReturnFlow ? 'Return workflow' : area || 'Destination'),
      icon: isReturnFlow ? RotateCcw : CheckCircle2,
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
          className={`tracking-bar-fill ${isReturnFlow ? 'returned' : ''}`}
          style={{ width: fillPct }}
        />
      </div>

      <div className="tracking-steps-grid">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const active = idx <= stepIndex;
          const returnedNode = idx === 2 && isReturnFlow;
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
