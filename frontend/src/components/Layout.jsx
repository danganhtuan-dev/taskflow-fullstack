import { NavLink, Outlet } from 'react-router-dom';
import { Activity, FolderKanban, KanbanSquare, LayoutDashboard, ListTodo, LogOut, Sparkles, UserRound, UsersRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { labelOf } from '../utils/labels.js';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><KanbanSquare size={24} /></div>
          <div>
            <strong>TaskFlow</strong>
            <span>Dang Anh Tuan</span>
          </div>
        </div>

        <div className="sidebar-highlight">
          <Sparkles size={18} />
          <span>Quản lý dự án</span>
        </div>

        <nav>
          <NavLink to="/"><LayoutDashboard size={18} /> Tổng quan</NavLink>
          <NavLink to="/projects"><FolderKanban size={18} /> Dự án</NavLink>
          <NavLink to="/tasks"><ListTodo size={18} /> Công việc</NavLink>
          <NavLink to="/activity"><Activity size={18} /> Hoạt động</NavLink>
          {(user?.role === 'Admin' || user?.role === 'Manager') && <NavLink to="/users"><UsersRound size={18} /> Người dùng</NavLink>}
        </nav>

        <div className="profile">
          <div className="avatar"><UserRound size={18} /></div>
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
            <em>{labelOf(user?.role)}</em>
          </div>
        </div>
        <button className="ghost" onClick={logout}><LogOut size={16} /> Đăng xuất</button>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
