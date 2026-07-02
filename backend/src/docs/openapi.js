const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'TaskFlow API',
    version: '1.3.0',
    description: 'RESTful API quản lý người dùng, dự án, công việc, bình luận và lịch sử hoạt động.'
  },
  servers: [{ url: 'http://localhost:5000/api' }],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  },
  paths: {
    '/health': { get: { summary: 'Kiểm tra trạng thái API' } },
    '/auth/register': { post: { summary: 'Đăng ký tài khoản' } },
    '/auth/login': { post: { summary: 'Đăng nhập và nhận JWT' } },
    '/auth/me': { get: { summary: 'Lấy thông tin người dùng hiện tại' } },
    '/dashboard': { get: { summary: 'Thống kê tổng quan theo quyền truy cập' } },
    '/users': {
      get: { summary: 'Danh sách người dùng, hỗ trợ tìm kiếm, lọc và phân trang' },
      post: { summary: 'Quản trị viên tạo người dùng mới' }
    },
    '/users/{id}': {
      get: { summary: 'Chi tiết người dùng' },
      patch: { summary: 'Quản trị viên cập nhật người dùng' },
      delete: { summary: 'Quản trị viên xoá người dùng' }
    },
    '/projects': {
      get: { summary: 'Danh sách dự án theo quyền truy cập' },
      post: { summary: 'Quản trị viên hoặc quản lý tạo dự án' }
    },
    '/projects/{id}': {
      get: { summary: 'Chi tiết dự án' },
      patch: { summary: 'Cập nhật dự án, bao gồm danh sách thành viên' },
      delete: { summary: 'Xoá dự án và các công việc liên quan' }
    },
    '/projects/{id}/members': {
      post: { summary: 'Thêm thành viên vào dự án' }
    },
    '/projects/{id}/members/{userId}': {
      delete: { summary: 'Xoá thành viên khỏi dự án' }
    },
    '/tasks': {
      get: { summary: 'Danh sách công việc, hỗ trợ tìm kiếm, lọc và phân trang' },
      post: { summary: 'Tạo công việc' }
    },
    '/tasks/{id}': {
      get: { summary: 'Chi tiết công việc' },
      patch: { summary: 'Cập nhật công việc. Thành viên chỉ được đổi trạng thái công việc được gán' },
      delete: { summary: 'Xoá công việc' }
    },
    '/tasks/{taskId}/comments': {
      get: { summary: 'Danh sách bình luận của công việc' },
      post: { summary: 'Tạo bình luận trong công việc' }
    },
    '/activities': { get: { summary: 'Lịch sử hoạt động theo quyền truy cập' } },
    '/activities/{id}': { get: { summary: 'Chi tiết lịch sử hoạt động' } }
  }
};

module.exports = openapi;
