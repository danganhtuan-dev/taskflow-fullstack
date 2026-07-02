import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client.js';
import Badge from '../components/Badge.jsx';
import LoadingState from '../components/LoadingState.jsx';
import { labelOf } from '../utils/labels.js';

const formatDateTime = (value) => value ? new Date(value).toLocaleString('vi-VN') : '';
const toPrettyJson = (value) => JSON.stringify(value || {}, null, 2);

export default function ActivityDetail() {
  const { id } = useParams();
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/activities/${id}`)
      .then((res) => setActivity(res.data.activity))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState text="Đang tải chi tiết hoạt động..." />;

  return (
    <section className="page fade-in">
      <div className="page-title">
        <div>
          <Link to="/activity" className="back-link">← Quay lại hoạt động</Link>
          <span className="eyebrow mt-8">Chi tiết hoạt động</span>
          <h1>Chi tiết hoạt động</h1>
          <p>Xem người thực hiện, đối tượng liên quan và dữ liệu chi tiết của thao tác.</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {activity && (
        <div className="detail-grid">
          <section className="panel soft-card activity-detail-card">
            <div className="section-heading">
              <div>
                <h2>{activity.message}</h2>
                <p>{formatDateTime(activity.createdAt)}</p>
              </div>
              <Badge type={activity.entityType}>{activity.entityType}</Badge>
            </div>

            <div className="info-list">
              <div><span>Hành động</span><strong>{labelOf(activity.action)}</strong></div>
              <div><span>Người thực hiện</span><strong>{activity.actor?.name || 'Hệ thống'}</strong><small>{activity.actor?.email}</small></div>
              <div><span>Dự án</span><strong>{activity.project?.name || activity.metadata?.projectName || 'Không có'}</strong></div>
              <div><span>Công việc</span><strong>{activity.task?.title || activity.metadata?.taskTitle || 'Không có'}</strong></div>
            </div>

            <div className="actions mt-20">
              {activity.project?._id && <Link className="button-link secondary" to={`/projects/${activity.project._id}`}>Mở dự án</Link>}
              {activity.task?._id && activity.project?._id && <Link className="button-link secondary" to={`/projects/${activity.project._id}`}>Xem công việc trong dự án</Link>}
            </div>
          </section>

          <section className="panel soft-card">
            <div className="section-heading"><div><h2>Dữ liệu chi tiết</h2><p>Thông tin phụ phục vụ kiểm tra và theo dõi thao tác.</p></div></div>
            <pre className="metadata-box">{toPrettyJson(activity.metadata)}</pre>
          </section>
        </div>
      )}
    </section>
  );
}
