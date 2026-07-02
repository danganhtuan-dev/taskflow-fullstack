import { useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'Member',
  isActive: true
};

const roleOptions = [
  { value: 'Admin', label: 'Quản trị viên' },
  { value: 'Manager', label: 'Quản lý' },
  { value: 'Member', label: 'Thành viên' }
];

export default function Users() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.role === 'Admin';

  const loadUsers = async () => {
    const res = await api.get(`/users?search=${encodeURIComponent(search)}&limit=100`);
    setUsers(res.data.items);
  };

  useEffect(() => {
    loadUsers().catch((err) => setError(err.message));
  }, [search]);

  const validateUserForm = (payload, passwordRequired = true) => {
    if (!payload.name.trim()) return 'Vui lòng nhập tên người dùng.';
    if (payload.name.trim().length < 2) return 'Tên người dùng tối thiểu 2 ký tự.';
    if (!payload.email.trim()) return 'Vui lòng nhập email.';
    if (!/^\S+@\S+\.\S+$/.test(payload.email.trim())) return 'Email không đúng định dạng.';
    if (passwordRequired && !payload.password) return 'Vui lòng nhập mật khẩu.';
    if (payload.password && payload.password.length < 6) return 'Mật khẩu tối thiểu 6 ký tự.';
    return '';
  };

  const createUser = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const validationError = validateUserForm(form, true);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await api.post('/users', form);
      setForm(emptyForm);
      setMessage('Đã tạo người dùng mới.');
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (item) => {
    setError('');
    setMessage('');
    setEditId(item._id);
    setEditForm({
      name: item.name || '',
      email: item.email || '',
      password: '',
      role: item.role || 'Member',
      isActive: Boolean(item.isActive)
    });
  };

  const cancelEdit = () => {
    setEditId('');
    setEditForm(emptyForm);
  };

  const saveUser = async (item) => {
    setError('');
    setMessage('');

    const validationError = validateUserForm(editForm, false);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    const payload = { ...editForm };
    if (!payload.password) delete payload.password;

    try {
      await api.patch(`/users/${item._id}`, payload);
      setMessage('Đã cập nhật người dùng.');
      cancelEdit();
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const removeUser = async (item) => {
    setError('');
    setMessage('');

    if (item._id === user?._id) {
      setError('Không thể xoá chính tài khoản đang đăng nhập.');
      return;
    }

    const confirmed = window.confirm(`Xoá người dùng "${item.name}"?`);
    if (!confirmed) return;

    setLoading(true);
    try {
      await api.delete(`/users/${item._id}`);
      setMessage('Đã xoá người dùng.');
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="page-title">
        <div>
          <h1>Người dùng</h1>
          <p>Quản trị viên có thể tạo, sửa và xoá người dùng. Quản lý chỉ xem danh sách.</p>
        </div>
        <input className="search" placeholder="Tìm người dùng..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      {isAdmin && (
        <form className="panel form-grid user-form" onSubmit={createUser}>
          <input placeholder="Tên người dùng" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Mật khẩu tối thiểu 6 ký tự" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {roleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <select value={String(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}>
            <option value="true">Đang hoạt động</option>
            <option value="false">Ngừng hoạt động</option>
          </select>
          <button disabled={loading}>Tạo người dùng</button>
        </form>
      )}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              {isAdmin && <th>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((item) => {
              const editing = editId === item._id;

              return (
                <tr key={item._id}>
                  <td>{editing ? <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /> : item.name}</td>
                  <td>{editing ? <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /> : item.email}</td>
                  <td>
                    {editing ? (
                      <>
                        <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                          {roleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                        <input
                          className="mt-8"
                          type="password"
                          placeholder="Mật khẩu mới nếu cần"
                          value={editForm.password}
                          onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                        />
                      </>
                    ) : <Badge type={item.role}>{item.role}</Badge>}
                  </td>
                  <td>
                    {editing ? (
                      <select value={String(editForm.isActive)} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'true' })}>
                        <option value="true">Đang hoạt động</option>
                        <option value="false">Ngừng hoạt động</option>
                      </select>
                    ) : item.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </td>
                  {isAdmin && (
                    <td>
                      {editing ? (
                        <div className="actions">
                          <button type="button" disabled={loading} onClick={() => saveUser(item)}>Lưu</button>
                          <button type="button" className="secondary" disabled={loading} onClick={cancelEdit}>Huỷ</button>
                        </div>
                      ) : (
                        <div className="actions">
                          <button type="button" className="secondary" disabled={loading} onClick={() => startEdit(item)}>Sửa</button>
                          <button type="button" className="danger" disabled={loading || item._id === user?._id} onClick={() => removeUser(item)}>Xoá</button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {!users.length && <tr><td colSpan={isAdmin ? 5 : 4}>Không có người dùng nào.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
