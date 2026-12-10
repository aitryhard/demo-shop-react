export default function ConfirmDialog({ dialog, onCancel, onConfirm }) {
  if (!dialog) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true">
        <h2 className="modal-title">{dialog.title}</h2>
        <p className="modal-text">{dialog.message}</p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Отмена
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {dialog.confirmLabel ?? "Удалить"}
          </button>
        </div>
      </div>
    </div>
  );
}
