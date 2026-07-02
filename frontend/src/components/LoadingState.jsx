export default function LoadingState({ text = 'Đang tải dữ liệu...' }) {
  return (
    <div className="loading-state">
      <span className="spinner" />
      <p>{text}</p>
    </div>
  );
}
