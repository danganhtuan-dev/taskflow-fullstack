import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Toast from '../components/Toast.jsx';
import { labelOf } from '../utils/labels.js';

const emptyForm = { name: '', description: '', status: 'Active', members: [] };

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const canManage = user?.role === 'Admin' || user?.role === 'Manager';

  const loadProjects = async () => {
    const res = await api.get(`/projects?search=${encodeURIComponent(search)}&limit=100`);
    setProjects(res.data.items);
  };

  const loadUsers = async () => {
    const res = await api.get('/users?limit=100');
    setUsers(res.data.items.filter((item) => item.isActive));
  };

  useEffect(() => {
    setPageLoading(true);
    loadProjects().catch((err) => setError(err.message)).finally(() => setPageLoading(false));
  }, [search]);

  useEffect(() => {
    if (!canManage) return;
    loadUsers().catch(() => setUsers([]));
  }, [canManage]);

  const toggleMember = (id, mode = 'create') => {
    const setter = mode === 'edit' ? setEditForm : setForm;
    setter((prev) => ({
      ...prev,
      members: prev.members.includes(id) ? prev.members.filter((item) => item !== id) : [...prev.members, id]
    }));
  };

  const resetMessages = () => { setError(''); setToast(''); };

  const createProject = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await api.post('/projects', form);
      setForm(emptyForm);
      setToast('Đã tạo dự án mới.');
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (project) => {
    resetMessages();
    setEditId(project._id);
    setEditForm({
      name: project.name || '',
      description: project.description || '',
      status: project.status || 'Active',
      members: project.members?.map((member) => member._id) || []
    });
  };

  const cancelEdit = () => { setEditId(''); setEditForm(emptyForm); };

  const saveProject = async (project) => {
    resetMessages();
    setLoading(true);
    try {
      await api.patch(`/projects/${project._id}`, editForm);
      setToast('Đã cập nhật dự án.');
      cancelEdit();
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const removeProject = async () => {
    if (!deleteTarget) return;
    resetMessages();
    setLoading(true);
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      setToast('Đã xoá dự án.');
      setDeleteTarget(null);
      await loadProjects();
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
          <span className="eyebrow">Không gian dự án</span>
          <h1>Dự án</h1>
          <p>Quản lý thông tin dự án, thành viên, trạng thái và mở trang chi tiết để theo dõi tiến độ.</p>
        </div>
        <input className="search" placeholder="Tìm dự án..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {error && <div className="alert error">{error}</div>}
      <Toast message={toast} onClose={() => setToast('')} />

      {canManage && (
        <form className="panel form-grid polished-form" onSubmit={createProject}>
          <input placeholder="Tên dự án" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="Active">Đang hoạt động</option><option value="Completed">Hoàn thành</option><option value="Archived">Lưu trữ</option>
          </select>
          <button disabled={loading}>Tạo dự án</button>
          <div className="members-picker">
            {users.map((item) => (
              <label key={item._id}>
                <input type="checkbox" checked={form.members.includes(item._id)} onChange={() => toggleMember(item._id)} />
                {item.name} <small>{labelOf(item.role)}</small>
              </label>
            ))}
          </div>
        </form>
      )}

      {pageLoading ? <LoadingState /> : (
        <div className="table-card polished-table">
          <table>
            <thead><tr><th>Tên</th><th>Chủ dự án</th><th>Trạng thái</th><th>Thành viên</th>{canManage && <th>Thao tác</th>}</tr></thead>
            <tbody>
              {projects.map((project) => {
                const editing = editId === project._id;
                return (
                  <tr key={project._id}>
                    <td>
                      {editing ? (
                        <div className="stack">
                          <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                          <input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                        </div>
                      ) : (
                        <div className="stack tiny-gap">
                          <Link className="entity-link" to={`/projects/${project._id}`}>{project.name}</Link>
                          <small>{project.description || 'Không có mô tả'}</small>
                        </div>
                      )}
                    </td>
                    <td>{project.owner?.name}</td>
                    <td>{editing ? (
                      <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                        <option value="Active">Đang hoạt động</option><option value="Completed">Hoàn thành</option><option value="Archived">Lưu trữ</option>
                      </select>
                    ) : <Badge type={project.status}>{project.status}</Badge>}</td>
                    <td>{editing ? (
                      <div className="members-picker inline-picker">
                        {users.map((item) => (
                          <label key={item._id}>
                            <input type="checkbox" checked={editForm.members.includes(item._id)} onChange={() => toggleMember(item._id, 'edit')} />
                            {item.name}
                          </label>
                        ))}
                      </div>
                    ) : (project.members?.map((member) => member.name).join(', ') || 'Chưa có thành viên')}</td>
                    {canManage && <td>{editing ? (
                      <div className="actions">
                        <button type="button" disabled={loading} onClick={() => saveProject(project)}>Lưu</button>
                        <button type="button" className="secondary" disabled={loading} onClick={cancelEdit}>Huỷ</button>
                      </div>
                    ) : (
                      <div className="actions">
                        <Link className="button-link secondary" to={`/projects/${project._id}`}>Chi tiết</Link>
                        <button type="button" className="secondary" disabled={loading} onClick={() => startEdit(project)}>Sửa</button>
                        <button type="button" className="danger" disabled={loading} onClick={() => setDeleteTarget(project)}>Xoá</button>
                      </div>
                    )}</td>}
                  </tr>
                );
              })}
              {!projects.length && <tr><td colSpan={canManage ? 5 : 4}>Không có dự án nào.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xoá dự án?"
        description={deleteTarget ? `Dự án "${deleteTarget.name}" và tất cả công việc thuộc dự án này sẽ bị xoá.` : ''}
        confirmText="Xoá dự án"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeProject}
      />
    </section>
  );
}
