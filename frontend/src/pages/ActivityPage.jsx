import { useEffect, useState } from 'react';
import api from '../api/client.js';
import ActivityFeed from '../components/ActivityFeed.jsx';
import LoadingState from '../components/LoadingState.jsx';

export default function ActivityPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/activities?limit=80')
      .then((res) => setItems(res.data.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState text="Đang tải lịch sử hoạt động..." />;

  return (
    <section className="page fade-in">
      <div className="page-title">
        <div>
          <span className="eyebrow">Lịch sử thao tác</span>
          <h1>Lịch sử hoạt động</h1>
          <p>Theo dõi các hành động tạo, sửa, xoá dự án, công việc, người dùng và bình luận trong hệ thống.</p>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="panel soft-card">
        <ActivityFeed items={items} />
      </div>
    </section>
  );
}
