export default function Loading() {
  return (
    <div role="status" className="center-state">
      <div className="center-state-card">
        <div className="loading-emblem" aria-hidden="true">
          <span className="loading-ring" />
          <svg
            viewBox="0 0 64 64"
            width="44"
            height="44"
            fill="none"
            className="loading-core-svg"
          >
            <circle
              cx="32"
              cy="32"
              r="24"
              fill="#0B1220"
              stroke="#67D9E8"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <path
              d="M14 33H23L27 21L33 43L37.5 28L41 33H50"
              stroke="#67D9E8"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="loading-bar" />
        <p>Đang khởi tạo không gian học tập AI…</p>
      </div>
    </div>
  );
}
