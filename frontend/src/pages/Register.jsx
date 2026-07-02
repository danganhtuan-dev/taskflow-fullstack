import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Vui lòng nhập họ tên.');
      return;
    }
    if (form.name.trim().length < 2) {
      setError('Họ tên tối thiểu 2 ký tự.');
      return;
    }
    if (!form.email.trim()) {
      setError('Vui lòng nhập email.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Email không đúng định dạng.');
      return;
    }
    if (!form.password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }
    if (form.password.length < 6) {
      setError('Mật khẩu tối thiểu 6 ký tự.');
      return;
    }

    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h1>Tạo tài khoản</h1>
        <p>Tài khoản đăng ký từ giao diện mặc định là Thành viên.</p>
        {error && <div className="alert error">{error}</div>}
        <label>Họ tên</label>
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label>Email</label>
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label>Mật khẩu</label>
        <input type="password" placeholder="Mật khẩu tối thiểu 6 ký tự" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button disabled={loading}>{loading ? 'Đang tạo...' : 'Đăng ký'}</button>
        <small>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></small>
      </form>
    </div>
  );
}
