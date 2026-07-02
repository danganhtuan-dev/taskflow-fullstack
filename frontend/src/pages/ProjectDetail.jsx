import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ActivityFeed from '../components/ActivityFeed.jsx';
import Badge from '../components/Badge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import TaskComments from '../components/TaskComments.jsx';
import Toast from '../components/Toast.jsx';
import { labelOf } from '../utils/labels.js';

const emptyTask = { title: '', description: '', status: 'Todo', priority: 'Medium', assignedTo: '', dueDate: '' };
const dateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyTask);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [memberSaving, setMemberSaving] = useState(false);
  const [openComments, setOpenComments] = useState('');
  const [removeMemberTarget, setRemoveMemberTarget] = useState(null);

  const canManage = user?.role === 'Admin' || user?.role === 'Manager';

  const load = async () => {
    const projectRes = await api.get(`/projects/${id}`);
    setProject(projectRes.data.project);

    const [taskRes, activityRes] = await Promise.allSettled([
      api.get(`/tasks?project=${id}&limit=100`),
      api.get(`/activities?project=${id}&limit=20`)
    ]);

    if (taskRes.status === 'fulfilled') {
      setTasks(taskRes.value.data.items || []);
    } else {
      setTasks([]);
      setError(taskRes.reason?.message || 'Không tải được danh sách công việc của dự án.');
    }

    if (activityRes.status === 'fulfilled') {
      setActivities(activityRes.value.data.items || []);
    } else {
      setActivities([]);
    }
  };

  const loadUsers = async () => {
    if (!canManage) return;
    const res = await api.get('/users?limit=100&isActive=true');
    setUsers(res.data.items || []);
  };

  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.all([load(), loadUsers()]).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [id, canManage]);

  const members = useMemo(() => {
    if (!project) return [];
    const list = [...(project.members || [])];
    if (project.owner && !list.some((item) => item._id === project.owner._id)) list.unshift(project.owner);
    return list;
  }, [project]);

  const availableUsers = useMemo(() => {
    const memberIds = new Set(members.map((member) => member._id));
    return users.filter((item) => !memberIds.has(item._id));
  }, [users, members]);

  const progress = useMemo(() => {
    if (!tasks.length) return 0;
    return Math.round((tasks.filter((task) => task.status === 'Done').length / tasks.length) * 100);
  }, [tasks]);

  const resetMessages = () => { setError(''); setToast(''); };

  const createTask = async (event) => {
    event.preventDefault();
    resetMessages();
    setSaving(true);
    try {
      await api.post('/tasks', { ...form, project: id, assignedTo: form.assignedTo || null, dueDate: form.dueDate || null });
      setForm(emptyTask);
      setToast('Đã tạo công việc trong dự án.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (task, status) => {
    resetMessages();
    try {
      await api.patch(`/tasks/${task._id}`, { status });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addMember = async (userId) => {
    resetMessages();
    setMemberSaving(true);
    try {
      await api.post(`/projects/${id}/members`, { userId });
      setToast('Đã thêm thành viên vào dự án.');
      await Promise.all([load(), loadUsers()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberSaving(false);
    }
  };

  const removeMember = async () => {
    if (!removeMemberTarget) return;
    resetMessages();
    setMemberSaving(true);
    try {
      await api.delete(`/projects/${id}/members/${removeMemberTarget._id}`);
      setToast('Đã xoá thành viên khỏi dự án.');
      setRemoveMemberTarget(null);
      await Promise.all([load(), loadUsers()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberSaving(false);
    }
  };

  if (loading) return <LoadingState text="Đang tải dự án..." />;
  if (!project) {
    return (
      <section className="page fade-in">
        <Link to="/projects" className="back-link">← Quay lại dự án</Link>
        <div className="alert error mt-20">{error || 'Không tìm thấy dự án.'}</div>
      </section>
    );
  }

  return (
    <section className="page fade-in">
      <div className="project-hero">
        <div>
          <Link to="/projects" className="back-link">← Quay lại dự án</Link>
          <div className="title-row">
            <h1>{project.name}</h1>
            <Badge type={project.status}>{project.status}</Badge>
          </div>
          <p>{project.description || 'Không có mô tả'}</p>
        </div>
        <div className="progress-card">
          <ProgressBar value={progress} label="Tiến độ dự án" />
          <small>{tasks.filter((task) => task.status === 'Done').length}/{tasks.length} công việc hoàn thành</small>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      <Toast message={toast} onClose={() => setToast('')} />

      <div className="detail-grid">
        <section className="panel soft-card">
          <div className="section-heading"><div><h2>Thành viên</h2><p>Quản trị viên hoặc quản lý có thể thêm/xoá thành viên khỏi dự án.</p></div></div>
          <div className="member-grid">
            {members.map((member) => {
              const isOwner = project.owner?._id === member._id;
              return (
                <article className="member-pill member-pill-manage" key={member._id}>
                  <span>{member.name?.slice(0, 1)}</span>
                  <div><strong>{member.name}</strong><small>{labelOf(member.role)}{isOwner ? ' • Chủ dự án' : ''}</small></div>
                  {canManage && !isOwner && (
                    <button type="button" className="danger tiny-button" disabled={memberSaving} onClick={() => setRemoveMemberTarget(member)}>Xoá</button>
                  )}
                </article>
              );
            })}
          </div>

          {canManage && (
            <div className="member-add-box">
              <h3>Thêm thành viên</h3>
              <div className="candidate-list">
                {availableUsers.map((item) => (
                  <button key={item._id} type="button" className="secondary candidate-button" disabled={memberSaving} onClick={() => addMember(item._id)}>
                    + {item.name} <small>{labelOf(item.role)}</small>
                  </button>
                ))}
                {!availableUsers.length && <div className="empty-soft">Không còn người dùng đang hoạt động nào để thêm.</div>}
              </div>
            </div>
          )}
        </section>

        <section className="panel soft-card">
          <div className="section-heading"><div><h2>Hoạt động</h2><p>Hoạt động mới nhất của dự án. Bấm vào từng dòng để xem chi tiết.</p></div></div>
          <ActivityFeed items={activities} compact />
        </section>
      </div>

      {canManage && (
        <form className="panel task-form polished-form mt-20" onSubmit={createTask}>
          <input placeholder="Tên công việc" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
            <option value="">Chưa gán</option>
            {members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
          </select>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option></select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="Low">Thấp</option><option value="Medium">Trung bình</option><option value="High">Cao</option></select>
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          <button disabled={saving}>Tạo công việc</button>
        </form>
      )}

      <section className="panel soft-card mt-20">
        <div className="section-heading"><div><h2>Công việc trong dự án</h2><p>Đổi trạng thái nhanh và trao đổi qua bình luận.</p></div></div>
        <div className="project-task-columns">
          {['Todo', 'In Progress', 'Done'].map((status) => (
            <div className="mini-column" key={status}>
              <h3>{labelOf(status)}</h3>
              {tasks.filter((task) => task.status === status).map((task) => (
                <article className="task-card polished" key={task._id}>
                  <div className="task-topline"><Badge type={task.priority}>{task.priority}</Badge></div>
                  <strong>{task.title}</strong>
                  <p>{task.description || 'Không có mô tả'}</p>
                  <small>{task.assignedTo?.name || 'Chưa gán'}{task.dueDate ? ` • ${dateInput(task.dueDate)}` : ''}</small>
                  <div className="task-mini-actions">
                    <select value={task.status} onChange={(e) => updateStatus(task, e.target.value)}>
                      <option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option>
                    </select>
                    <button type="button" className="secondary" onClick={() => setOpenComments(openComments === task._id ? '' : task._id)}>
                      {openComments === task._id ? 'Ẩn bình luận' : 'Bình luận'}
                    </button>
                  </div>
                  {openComments === task._id && <TaskComments taskId={task._id} onChanged={load} />}
                </article>
              ))}
              {!tasks.filter((task) => task.status === status).length && <div className="empty-soft">Trống</div>}
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(removeMemberTarget)}
        title="Xoá thành viên khỏi dự án?"
        description={removeMemberTarget ? `Bạn muốn xoá ${removeMemberTarget.name} khỏi dự án "${project.name}"?` : ''}
        confirmText="Xoá thành viên"
        danger
        onCancel={() => setRemoveMemberTarget(null)}
        onConfirm={removeMember}
      />
    </section>
  );
}
