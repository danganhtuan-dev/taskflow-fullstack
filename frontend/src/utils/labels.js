export const ROLE_LABELS = {
  Admin: 'Quản trị viên',
  Manager: 'Quản lý',
  Member: 'Thành viên'
};

export const PROJECT_STATUS_LABELS = {
  Active: 'Đang hoạt động',
  Completed: 'Hoàn thành',
  Archived: 'Lưu trữ'
};

export const TASK_STATUS_LABELS = {
  Todo: 'Cần làm',
  'In Progress': 'Đang làm',
  Done: 'Hoàn thành'
};

export const PRIORITY_LABELS = {
  Low: 'Thấp',
  Medium: 'Trung bình',
  High: 'Cao'
};

export const ENTITY_LABELS = {
  Project: 'Dự án',
  Task: 'Công việc',
  User: 'Người dùng',
  Comment: 'Bình luận',
  System: 'Hệ thống'
};

export const ACTION_LABELS = {
  'user.created': 'Tạo người dùng',
  'user.updated': 'Cập nhật người dùng',
  'user.deleted': 'Xoá người dùng',
  'project.created': 'Tạo dự án',
  'project.updated': 'Cập nhật dự án',
  'project.deleted': 'Xoá dự án',
  'project.member.added': 'Thêm thành viên',
  'project.member.removed': 'Xoá thành viên',
  'project.member.not_found': 'Không tìm thấy thành viên',
  'project.member.exists': 'Thành viên đã có trong dự án',
  'task.created': 'Tạo công việc',
  'task.updated': 'Cập nhật công việc',
  'task.status.updated': 'Đổi trạng thái công việc',
  'task.deleted': 'Xoá công việc',
  'comment.created': 'Tạo bình luận'
};

export const labelOf = (value) => (
  ROLE_LABELS[value]
  || PROJECT_STATUS_LABELS[value]
  || TASK_STATUS_LABELS[value]
  || PRIORITY_LABELS[value]
  || ENTITY_LABELS[value]
  || ACTION_LABELS[value]
  || value
);
