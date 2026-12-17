export default function SubmitTruckButton({
  type = 'submit',
  className = 'btn btn-primary',
  loading = false,
  disabled = false,
  loadingLabel = 'Processing...',
  onClick,
  style,
  title,
  children,
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      className={`${className} btn-truck-submit ${loading ? 'is-loading' : ''}`}
      disabled={isDisabled}
      onClick={onClick}
      style={style}
      title={title}
      aria-busy={loading}
    >
      {loading ? (
        <span className="btn-truck-content">
          <span className="btn-truck-track" aria-hidden="true">
            <svg
              className="btn-truck-svg"
              width="28"
              height="16"
              viewBox="0 0 28 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="1" y="2" width="15" height="9" rx="2" fill="#F97316" stroke="#FFFFFF" strokeWidth="1" />
              <path d="M16 5H22L26 8.5V11H16V5Z" fill="#172B4D" stroke="#FFFFFF" strokeWidth="0.9" />
              <rect x="18" y="6.2" width="4.2" height="2.6" rx="0.6" fill="#DBEAFE" />
              <circle cx="6.5" cy="12.5" r="2.3" fill="#172B4D" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="21" cy="12.5" r="2.3" fill="#172B4D" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
            <span className="btn-truck-road" />
          </span>
          <span className="btn-truck-label">{loadingLabel}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
