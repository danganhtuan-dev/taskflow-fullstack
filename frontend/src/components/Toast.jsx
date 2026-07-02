export default function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;
  return (
    <div className={`toast toast-${type}`}>
      <span>{message}</span>
      {onClose && <button type="button" className="toast-close" onClick={onClose}>×</button>}
    </div>
  );
}
