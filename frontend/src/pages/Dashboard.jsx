import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, FolderKanban, ListTodo, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import ActivityFeed from '../components/ActivityFeed.jsx';
import Badge from '../components/Badge.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ProgressBar from '../components/ProgressBar.jsx';

const formatDate = (value) => value ? new Date(value).toLocaleDateString('vi-VN') : 'Chưa có hạn hoàn thành';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState text="Đang tải tổng quan..." />;

  const stats = data?.stats || {};
  const projects = data?.projects || [];
  const recentTasks = data?.recentTasks || [];

  return (
    <section className="page fade-in">
      <div className="hero-panel">
        <div>
          <span className="eyebrow">Tổng quan TaskFlow</span>
          <h1>Tổng quan quản lý công việc</h1>
          <p>Theo dõi dự án, tiến độ công việc, hạn hoàn thành và lịch sử hoạt động trong một màn hình.</p>
        </div>
        <Link className="hero-action" to="/projects">Xem dự án</Link>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="stats-grid modern-stats">
        <article><FolderKanban size={22} /><span>Dự án</span><strong>{stats.totalProjects || 0}</strong><small>{stats.activeProjects || 0} đang hoạt động</small></article>
        <article><ListTodo size={22} /><span>Tổng công việc</span><strong>{stats.totalTasks || 0}</strong><small>{stats.tasksByStatus?.['In Progress'] || 0} đang làm</small></article>
        <article><CheckCircle2 size={22} /><span>Hoàn thành</span><strong>{stats.tasksByStatus?.Done || 0}</strong><small>Công việc hoàn thành</small></article>
        <article><AlertTriangle size={22} /><span>Quá hạn</span><strong>{stats.overdueTasks || 0}</strong><small>Cần xử lý</small></article>
      </div>

      <div className="dashboard-grid">
        <section className="panel soft-card">
          <div className="section-heading">
            <div><h2>Tiến độ dự án</h2><p>Phần trăm công việc đã hoàn thành trong từng dự án.</p></div>
            <TrendingUp size={20} />
          </div>
          <div className="project-progress-list">
            {projects.slice(0, 6).map((project) => (
              <Link to={`/projects/${project._id}`} className="project-progress-item" key={project._id}>
                <div>
                  <strong>{project.name}</strong>
                  <small>{project.doneTasks}/{project.totalTasks} công việc hoàn thành</small>
                </div>
                <ProgressBar value={project.progress} />
              </Link>
            ))}
            {!projects.length && <div className="empty-soft">Chưa có dự án.</div>}
          </div>
        </section>

        <section className="panel soft-card">
          <div className="section-heading">
            <div><h2>Hoạt động gần đây</h2><p>Lịch sử thao tác mới nhất.</p></div>
            <Clock3 size={20} />
          </div>
          <ActivityFeed items={data?.recentActivities || []} compact />
        </section>
      </div>

      <section className="panel soft-card mt-20">
        <div className="section-heading">
          <div><h2>Công việc mới cập nhật</h2><p>Những công việc cần theo dõi gần đây.</p></div>
          <Link to="/tasks">Xem tất cả</Link>
        </div>
        <div className="task-card-grid">
          {recentTasks.map((task) => (
            <article className="task-card polished" key={task._id}>
              <div className="task-topline">
                <Badge type={task.status}>{task.status}</Badge>
                <Badge type={task.priority}>{task.priority}</Badge>
              </div>
              <strong>{task.title}</strong>
              <p>{task.project?.name || 'Không rõ dự án'}</p>
              <small>{task.assignedTo?.name || 'Chưa gán'} • {formatDate(task.dueDate)}</small>
            </article>
          ))}
          {!recentTasks.length && <div className="empty-soft">Chưa có công việc.</div>}
        </div>
      </section>
    </section>
  );
}
