const ICONS = {
  error: "✕",
  warning: "!",
  info: "i",
};

export default function Notification({ notice, onClose }) {
  if (!notice) {
    return null;
  }

  return (
    <div className={`notice notice-${notice.type}`} role="status">
      <div className="notice-body">
        <span className="notice-icon" aria-hidden="true">
          {ICONS[notice.type] ?? "i"}
        </span>
        <div>
          <strong>{notice.title}. </strong>
          <span>{notice.message}</span>
        </div>
      </div>
      <button type="button" className="btn" onClick={onClose}>
        Закрыть
      </button>
    </div>
  );
}
