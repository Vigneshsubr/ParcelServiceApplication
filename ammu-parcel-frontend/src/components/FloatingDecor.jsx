function MiniTruckWatermark() {
  return (
    <svg width="118" height="64" viewBox="0 0 118 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 56H114" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
      <rect x="18" y="14" width="52" height="32" rx="5" fill="#F97316" fillOpacity="0.16" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="26" y="21" width="14" height="12" rx="2" fill="#FFF1E8" fillOpacity="0.7" />
      <path d="M72 22H90C94 22 98 25 100 29L106 38V46H72V22Z" fill="#172B4D" fillOpacity="0.16" stroke="#172B4D" strokeOpacity="0.3" strokeWidth="1.5" />
      <path d="M77 26H89L95 35H77V26Z" fill="#DBEAFE" fillOpacity="0.7" />
      <circle cx="34" cy="48" r="6" fill="#172B4D" fillOpacity="0.28" />
      <circle cx="90" cy="48" r="6" fill="#172B4D" fillOpacity="0.28" />
    </svg>
  );
}

function MiniParcelStackWatermark() {
  return (
    <svg width="92" height="72" viewBox="0 0 92 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M8 60C24 44 46 42 82 50" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
      <rect x="14" y="28" width="32" height="28" rx="4" fill="#FFF1E8" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M30 28V56" stroke="#F97316" strokeOpacity="0.3" strokeWidth="2.5" />
      <rect x="48" y="34" width="24" height="22" rx="4" fill="#F0F9FF" stroke="#243B5A" strokeOpacity="0.25" strokeWidth="1.5" />
      <path d="M60 34V56" stroke="#243B5A" strokeOpacity="0.22" strokeWidth="2" />
      <path d="M40 8C35.5 8 32 11.5 32 16C32 22 40 28 40 28C40 28 48 22 48 16C48 11.5 44.5 8 40 8Z" fill="#172B4D" fillOpacity="0.22" />
      <rect x="38" y="14" width="4" height="4" rx="1" fill="#F97316" fillOpacity="0.55" />
    </svg>
  );
}

function CornerParcelIcon() {
  return (
    <svg width="78" height="58" viewBox="0 0 78 58" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6 48C22 36 42 36 70 16" stroke="#F97316" strokeOpacity="0.25" strokeWidth="1.6" strokeDasharray="4 4" />
      <rect x="38" y="16" width="28" height="24" rx="4" fill="#FFF1E8" fillOpacity="0.75" stroke="#F97316" strokeOpacity="0.28" strokeWidth="1.4" />
      <path d="M52 16V40" stroke="#F97316" strokeOpacity="0.28" strokeWidth="2.4" />
      <path d="M38 25H66" stroke="#FDBA74" strokeOpacity="0.4" strokeWidth="1.5" />
    </svg>
  );
}

export default function FloatingDecor({ variant = 'workspace' }) {
  if (variant === 'card') {
    return (
      <div className="decor-layer" aria-hidden="true">
        <div className="deco-courier anim-float-a" style={{ top: '2px', right: '4px', opacity: 0.75 }}>
          <CornerParcelIcon />
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-decor no-print" aria-hidden="true">
      <div className="deco-courier anim-float-a" style={{ top: '88px', right: '28px', opacity: 0.9 }}>
        <MiniTruckWatermark />
      </div>
      <div className="deco-courier anim-float-b" style={{ bottom: '28px', left: '22px', opacity: 0.9 }}>
        <MiniParcelStackWatermark />
      </div>
      <div className="deco-courier anim-float-c" style={{ bottom: '110px', right: '40px', opacity: 0.65 }}>
        <CornerParcelIcon />
      </div>
      <span className="deco-dots" style={{ top: '126px', right: '14px', opacity: 0.45 }} />
      <span className="deco-dots" style={{ bottom: '24px', left: '116px', opacity: 0.35 }} />
    </div>
  );
}
