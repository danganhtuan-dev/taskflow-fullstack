import { Link } from 'react-router-dom';

const formatTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
};

const getActivityLink = (item) => `/activity/${item._id}`;

export default function ActivityFeed({ items = [], compact = false, clickable = true }) {
  if (!items.length) return <div className="empty-soft">Chưa có hoạt động.</div>;

  return (
    <div className={`activity-feed ${compact ? 'compact' : ''}`}>
      {items.map((item) => {
        const body = (
          <>
            <span className="activity-dot" />
            <div>
              <p>{item.message}</p>
              <small>
                {formatTime(item.createdAt)}
                {item.project?.name ? ` • ${item.project.name}` : ''}
                {item.task?.title ? ` • ${item.task.title}` : ''}
              </small>
            </div>
          </>
        );

        return clickable ? (
          <Link className="activity-item activity-link" key={item._id} to={getActivityLink(item)}>
            {body}
          </Link>
        ) : (
          <article className="activity-item" key={item._id}>{body}</article>
        );
      })}
    </div>
  );
}
