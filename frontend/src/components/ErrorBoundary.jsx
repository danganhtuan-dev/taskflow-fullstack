import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('TaskFlow render error:', error, info);
  }

  clearSession = () => {
    localStorage.removeItem('taskflow_token');
    localStorage.removeItem('taskflow_user');
    window.location.href = '/login';
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>TaskFlow gặp lỗi khi hiển thị</h1>
          <p>Hãy xoá phiên đăng nhập cũ rồi tải lại trang.</p>
          <div className="alert error">{this.state.error.message || 'Lỗi hiển thị giao diện'}</div>
          <button type="button" onClick={this.clearSession}>Xoá phiên đăng nhập và mở lại</button>
        </section>
      </main>
    );
  }
}
