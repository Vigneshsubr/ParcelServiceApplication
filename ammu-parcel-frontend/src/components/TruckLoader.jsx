export default function TruckLoader({ label = 'Loading...', compact = false }) {
  return (
    <div className={`truck-loader-box ${compact ? 'compact' : ''}`} role="status" aria-live="polite">
      <div className="loader">
        <div className="truckWrapper">
          <div className="truckBody">
            <svg
              width="130"
              height="62"
              viewBox="0 0 130 62"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Orange Cargo Container */}
              <rect x="4" y="6" width="76" height="40" rx="6" fill="#F97316" />
              <rect x="4" y="34" width="76" height="12" rx="3" fill="#EA580C" />
              <path d="M14 14H42" stroke="#FFF1E8" strokeWidth="3" strokeLinecap="round" />
              <path d="M14 22H32" stroke="#FED7AA" strokeWidth="2.5" strokeLinecap="round" />
              {/* Small parcel mark on side */}
              <rect x="54" y="13" width="16" height="14" rx="2.5" fill="#FFF1E8" />
              <path d="M62 13V27" stroke="#F97316" strokeWidth="2" />

              {/* Deep Navy Cab */}
              <path
                d="M82 18H106C110 18 114 21 116 25L124 35C125 36.5 126 38.5 126 41V46H82V18Z"
                fill="#172B4D"
              />
              {/* Windshield */}
              <path
                d="M88 22H104C106.5 22 108.5 23.5 110 26L114 33H88V22Z"
                fill="#DBEAFE"
              />
              {/* Headlight & bumper */}
              <rect x="120" y="38" width="6" height="4" rx="1.5" fill="#FDE047" />
              <rect x="2" y="44" width="125" height="4" rx="2" fill="#243B5A" />
            </svg>
          </div>

          <div className="truckTires">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#172B4D" />
              <circle cx="12" cy="12" r="5" fill="#E2E8F0" />
              <circle cx="12" cy="12" r="2.2" fill="#F97316" />
            </svg>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#172B4D" />
              <circle cx="12" cy="12" r="5" fill="#E2E8F0" />
              <circle cx="12" cy="12" r="2.2" fill="#F97316" />
            </svg>
          </div>

          <div className="road" />

          <svg
            className="lampPost"
            width="28"
            height="72"
            viewBox="0 0 28 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect x="18" y="10" width="4" height="60" rx="2" fill="#243B5A" />
            <path d="M18 14C18 9 14 6 8 6H3" stroke="#243B5A" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="6" cy="9" rx="5" ry="2.8" fill="#F97316" />
          </svg>
        </div>
      </div>

      {label && <span className="truck-loader-label">{label}</span>}
    </div>
  );
}
