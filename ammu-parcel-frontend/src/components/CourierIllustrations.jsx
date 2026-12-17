import signinBg from '../assets/signin-bg.jpg';

export function CourierTruckIllustration({ className = '' }) {
  return (
    <svg
      className={`courier-truck-svg ${className}`}
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="AMMU PARCEL SERVICE delivery van illustration"
    >
      <rect x="48" y="162" width="268" height="8" rx="4" fill="#CBD5E1" fillOpacity="0.45" />
      <path d="M22 72H56" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
      <path d="M12 90H46" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M28 108H54" stroke="#93C5FD" strokeWidth="3.5" strokeLinecap="round" />

      <rect x="44" y="108" width="38" height="34" rx="5" fill="#FDBA74" stroke="#EA580C" strokeWidth="2" />
      <path d="M63 108V142" stroke="#FFF1E8" strokeWidth="4" />
      <rect x="52" y="84" width="26" height="24" rx="4" fill="#FED7AA" stroke="#F97316" strokeWidth="2" />
      <path d="M65 84V108" stroke="#FFF1E8" strokeWidth="3" />

      <rect x="86" y="42" width="148" height="96" rx="12" fill="#F97316" />
      <rect x="86" y="114" width="148" height="24" rx="5" fill="#EA580C" />

      <rect x="104" y="60" width="112" height="40" rx="8" fill="#FFFFFF" />
      <text
        x="160"
        y="78"
        textAnchor="middle"
        fill="#172B4D"
        fontSize="11.5"
        fontWeight="800"
        fontFamily="Inter, system-ui, sans-serif"
      >
        AMMU PARCEL
      </text>
      <text
        x="160"
        y="92"
        textAnchor="middle"
        fill="#EA580C"
        fontSize="9"
        fontWeight="700"
        fontFamily="Inter, system-ui, sans-serif"
      >
        EXPRESS DISPATCH
      </text>

      <path
        d="M236 62H280C290 62 299 68 304 77L322 104C325 109 327 115 327 121V138H236V62Z"
        fill="#172B4D"
      />
      <path d="M248 73H278C284 73 290 77 293 82L304 99H248V73Z" fill="#DBEAFE" />
      <rect x="248" y="108" width="16" height="4" rx="2" fill="#94A3B8" />
      <rect x="315" y="118" width="12" height="8" rx="3" fill="#FDE047" />
      <rect x="78" y="136" width="252" height="10" rx="5" fill="#243B5A" />

      <circle cx="134" cy="148" r="20" fill="#172B4D" />
      <circle cx="134" cy="148" r="10" fill="#E2E8F0" />
      <circle cx="134" cy="148" r="4" fill="#F97316" />

      <circle cx="284" cy="148" r="20" fill="#172B4D" />
      <circle cx="284" cy="148" r="10" fill="#E2E8F0" />
      <circle cx="284" cy="148" r="4" fill="#F97316" />

      <path
        d="M312 28C304.8 28 299 33.8 299 41C299 50.2 312 62 312 62C312 62 325 50.2 325 41C325 33.8 319.2 28 312 28Z"
        fill="#172B4D"
      />
      <rect x="309" y="38" width="6" height="6" rx="1.5" fill="#F97316" />
    </svg>
  );
}

export function CourierEmptyIllustration({ title = 'No parcels found', subtitle = 'Records will appear here once booked or filtered.' }) {
  return (
    <div className="empty-state-box">
      <svg width="110" height="78" viewBox="0 0 110 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="18" y="64" width="74" height="5" rx="2.5" fill="#E2E8F0" />
        <path d="M18 52C30 34 52 28 86 38" stroke="#CBD5E1" strokeWidth="2" strokeDasharray="4 4" />
        <rect x="33" y="26" width="40" height="34" rx="6" fill="#FFF1E8" stroke="#F97316" strokeWidth="2" />
        <path d="M33 36H73" stroke="#FDBA74" strokeWidth="2" />
        <path d="M53 26V60" stroke="#FED7AA" strokeWidth="3" />
        <rect x="74" y="12" width="22" height="20" rx="6" fill="#F0F9FF" stroke="#243B5A" strokeWidth="1.8" />
        <path
          d="M85 16C82.2 16 80 18.2 80 21C80 24.5 85 29 85 29C85 29 90 24.5 90 21C90 18.2 87.8 16 85 16Z"
          fill="#F97316"
        />
      </svg>
      <div className="empty-state-title">{title}</div>
      <div className="empty-state-sub">{subtitle}</div>
    </div>
  );
}

export function TrackingBackdrop() {
  return (
    <div className="signin-bg-layer" aria-hidden="true">
      <img src={signinBg} alt="" className="signin-bg-image" />
      <div className="signin-bg-scrim" />

      {/* Subtle Animated Road Strip & Moving Delivery Van */}
      <div className="signin-truck-lane">
        <div className="signin-truck-mover">
          <CourierTruckIllustration className="signin-mini-van" />
        </div>
      </div>
    </div>
  );
}
