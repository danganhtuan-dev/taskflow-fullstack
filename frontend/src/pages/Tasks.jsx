import { useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import LoadingState from '../components/LoadingState.jsx';
import TaskComments from '../components/TaskComments.jsx';
import Toast from '../components/Toast.jsx';

const emptyForm = { title: '', description: '', status: 'Todo', priority: 'Medium', project: '', assignedTo: '', dueDate: '' };
const toDateInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', status: '', project: '' });
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [openComments, setOpenComments] = useState('');

  const canManage = user?.role === 'Admin' || user?.role === 'Manager';

  const loadTasks = async () => {
    const params = new URLSearchParams({ limit: '100' });
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, value));
    const res = await api.get(`/tasks?${params.toString()}`);
    setTasks(res.data.items);
  };

  const loadOptions = async () => {
    const projectRes = await api.get('/projects?limit=100');
    setProjects(projectRes.data.items);
    if (projectRes.data.items[0]) setForm((prev) => ({ ...prev, project: prev.project || projectRes.data.items[0]._id }));

    if (canManage) {
      const userRes = await api.get('/users?limit=100');
      setUsers(userRes.data.items.filter((item) => item.isActive));
    }
  };

  useEffect(() => {
    setPageLoading(true);
    loadTasks().catch((err) => setError(err.message)).finally(() => setPageLoading(false));
  }, [filters]);

  useEffect(() => { loadOptions().catch(() => {}); }, [canManage]);

  const getProjectMembers = (projectId) => {
    const selectedProject = projects.find((project) => project._id === projectId);
    if (!selectedProject) return [];
    const members = [...(selectedProject.members || [])];
    if (selectedProject.owner && !members.some((member) => member._id === selectedProject.owner._id)) members.unshift(selectedProject.owner);
    return members.filter((member) => users.some((item) => item._id === member._id));
  };

  const createProjectMembers = useMemo(() => getProjectMembers(form.project), [projects, users, form.project]);
  const editProjectMembers = useMemo(() => getProjectMembers(editForm.project), [projects, users, editForm.project]);
  const resetMessages = () => { setError(''); setToast(''); };

  const createTask = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await api.post('/tasks', { ...form, assignedTo: form.assignedTo || null, dueDate: form.dueDate || null });
      setForm({ ...emptyForm, project: form.project });
      setToast('Đã tạo công việc mới.');
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (task, status) => {
    resetMessages();
    try {
      await api.patch(`/tasks/${task._id}`, { status });
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (task) => {
    resetMessages();
    setEditId(task._id);
    setEditForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'Todo',
      priority: task.priority || 'Medium',
      project: task.project?._id || task.project || '',
      assignedTo: task.assignedTo?._id || '',
      dueDate: toDateInput(task.dueDate)
    });
  };

  const cancelEdit = () => { setEditId(''); setEditForm(emptyForm); };

  const saveTask = async (task) => {
    resetMessages();
    setLoading(true);
    try {
      await api.patch(`/tasks/${task._id}`, { ...editForm, assignedTo: editForm.assignedTo || null, dueDate: editForm.dueDate || null });
      setToast('Đã cập nhật công việc.');
      cancelEdit();
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const removeTask = async () => {
    if (!deleteTarget) return;
    resetMessages();
    setLoading(true);
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      setToast('Đã xoá công việc.');
      setDeleteTarget(null);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page fade-in">
      <div className="page-title">
        <div>
          <span className="eyebrow">Bảng công việc</span>
          <h1>Công việc</h1>
          <p>Quản lý nội dung, dự án, người được gán, trạng thái, mức ưu tiên, hạn hoàn thành và bình luận.</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      <Toast message={toast} onClose={() => setToast('')} />

      <div className="filters soft-filters">
        <input placeholder="Tìm công việc..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">Tất cả trạng thái</option><option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option>
        </select>
        <select value={filters.project} onChange={(e) => setFilters({ ...filters, project: e.target.value })}>
          <option value="">Tất cả dự án</option>
          {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
        </select>
      </div>

      {canManage && (
        <form className="panel task-form polished-form" onSubmit={createTask}>
          <input placeholder="Tên công việc" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <select value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value, assignedTo: '' })}>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select>
          <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
            <option value="">Chưa gán</option>{createProjectMembers.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
          </select>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option></select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="Low">Thấp</option><option value="Medium">Trung bình</option><option value="High">Cao</option></select>
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          <button disabled={loading || !form.project}>Tạo công việc</button>
        </form>
      )}

      {pageLoading ? <LoadingState /> : (
        <div className="task-list modern-task-list">
          {tasks.map((task) => {
            const editing = editId === task._id;
            if (editing) {
              return (
                <article className="task-row edit-task-row" key={task._id}>
                  <div className="task-edit-form">
                    <input placeholder="Tên công việc" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                    <input placeholder="Mô tả" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                    <select value={editForm.project} onChange={(e) => setEditForm({ ...editForm, project: e.target.value, assignedTo: '' })}>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select>
                    <select value={editForm.assignedTo} onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}><option value="">Chưa gán</option>{editProjectMembers.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select>
                    <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}><option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option></select>
                    <select value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}><option value="Low">Thấp</option><option value="Medium">Trung bình</option><option value="High">Cao</option></select>
                    <input type="date" value={editForm.dueDate} onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })} />
                  </div>
                  <div className="actions task-actions"><button type="button" disabled={loading} onClick={() => saveTask(task)}>Lưu</button><button type="button" className="secondary" disabled={loading} onClick={cancelEdit}>Huỷ</button></div>
                </article>
              );
            }
            return (
              <article className="task-row polished-task-row" key={task._id}>
                <div>
                  <div className="task-topline"><Badge type={task.status}>{task.status}</Badge><Badge type={task.priority}>{task.priority}</Badge></div>
                  <strong>{task.title}</strong>
                  <p>{task.description || 'Không có mô tả'}</p>
                  <small>{task.project?.name || 'Không rõ dự án'} • {task.assignedTo?.name || 'Chưa gán'}{task.dueDate ? ` • Hạn hoàn thành: ${toDateInput(task.dueDate)}` : ''}</small>
                  {openComments === task._id && <TaskComments taskId={task._id} onChanged={loadTasks} />}
                </div>
                <div className="actions task-actions">
                  <select value={task.status} onChange={(e) => updateStatus(task, e.target.value)}><option value="Todo">Cần làm</option><option value="In Progress">Đang làm</option><option value="Done">Hoàn thành</option></select>
                  <button type="button" className="secondary" onClick={() => setOpenComments(openComments === task._id ? '' : task._id)}>Bình luận</button>
                  {canManage && <button type="button" className="secondary" disabled={loading} onClick={() => startEdit(task)}>Sửa</button>}
                  {canManage && <button type="button" className="danger" disabled={loading} onClick={() => setDeleteTarget(task)}>Xoá</button>}
                </div>
              </article>
            );
          })}
          {!tasks.length && <div className="panel empty-state">Không có công việc nào.</div>}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xoá công việc?"
        description={deleteTarget ? `Công việc "${deleteTarget.title}" sẽ bị xoá khỏi dự án.` : ''}
        confirmText="Xoá công việc"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeTask}
      />
    </section>
  );
}
