import { useEffect, useState } from 'react';
import api from '../api/client.js';

const formatTime = (value) => new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

export default function TaskComments({ taskId, onChanged }) {
  const [items, setItems] = useState([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const load = async () => {
    setError('');
    const res = await api.get(`/tasks/${taskId}/comments`);
    setItems(res.data.items || []);
  };

  useEffect(() => {
    if (!taskId) return;
    setInitialLoading(true);
    load().catch((err) => setError(err.message)).finally(() => setInitialLoading(false));
  }, [taskId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    setLoading(true);
    setError('');
    try {
      await api.post(`/tasks/${taskId}/comments`, { content: content.trim() });
      setContent('');
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="comments-box">
      <div className="comment-header">
        <strong>Bình luận</strong>
        <button type="button" className="secondary tiny-button" onClick={() => load().catch((err) => setError(err.message))}>Tải lại</button>
      </div>
      {error && <div className="mini-error">{error}</div>}
      <form onSubmit={submit} className="comment-form">
        <input placeholder="Viết bình luận..." value={content} onChange={(e) => setContent(e.target.value)} />
        <button disabled={loading || !content.trim()}>{loading ? 'Đang gửi...' : 'Gửi'}</button>
      </form>
      <div className="comment-list">
        {initialLoading && <small>Đang tải bình luận...</small>}
        {!initialLoading && items.map((comment) => (
          <article key={comment._id} className="comment-item">
            <strong>{comment.author?.name || 'Không rõ người gửi'}</strong>
            <p>{comment.content}</p>
            <small>{formatTime(comment.createdAt)}</small>
          </article>
        ))}
        {!initialLoading && !items.length && <small>Chưa có bình luận.</small>}
      </div>
    </div>
  );
}
