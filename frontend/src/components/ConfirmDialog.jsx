export default function ConfirmDialog({ open, title, description, confirmText = 'Xác nhận', onConfirm, onCancel, danger = false }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel}>Huỷ</button>
          <button type="button" className={danger ? 'danger' : ''} onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
