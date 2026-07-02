require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');
const Comment = require('./models/Comment');
const Activity = require('./models/Activity');

const seed = async () => {
  await connectDB();

  await Promise.all([User.deleteMany(), Project.deleteMany(), Task.deleteMany(), Comment.deleteMany(), Activity.deleteMany()]);

  const admin = await User.create({ name: 'Quản trị viên', email: 'admin@taskflow.local', password: '123456', role: 'Admin' });
  const manager = await User.create({ name: 'Quản lý', email: 'manager@taskflow.local', password: '123456', role: 'Manager' });
  const member = await User.create({ name: 'Thành viên', email: 'member@taskflow.local', password: '123456', role: 'Member' });
  const designer = await User.create({ name: 'Thiết kế', email: 'designer@taskflow.local', password: '123456', role: 'Member' });

  const project = await Project.create({
    name: 'Dự án TaskFlow',
    description: 'Dự án mẫu để kiểm tra phân quyền, công việc, bình luận, lịch sử hoạt động và tổng quan.',
    owner: manager._id,
    members: [manager._id, member._id, designer._id]
  });

  const secondProject = await Project.create({
    name: 'Thiết kế lại website',
    description: 'Nâng cấp giao diện trang giới thiệu và trang tổng quan quản trị.',
    owner: admin._id,
    members: [admin._id, manager._id, designer._id],
    status: 'Active'
  });

  const tasks = await Task.create([
    {
      title: 'Thiết kế API Auth JWT',
      description: 'Đăng ký, đăng nhập và lấy thông tin tài khoản hiện tại.',
      status: 'Done',
      priority: 'High',
      project: project._id,
      assignedTo: member._id,
      createdBy: manager._id
    },
    {
      title: 'CRUD dự án và công việc',
      description: 'Tạo, đọc, sửa và xoá dự án/công việc.',
      status: 'In Progress',
      priority: 'High',
      project: project._id,
      assignedTo: member._id,
      createdBy: manager._id,
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3)
    },
    {
      title: 'Giao diện tổng quan React',
      description: 'Hiển thị dự án, công việc, bộ lọc và tìm kiếm.',
      status: 'Todo',
      priority: 'Medium',
      project: project._id,
      assignedTo: designer._id,
      createdBy: manager._id,
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
    },
    {
      title: 'Làm mềm UI sidebar',
      description: 'Gradient, thẻ bo góc, nhãn trạng thái và responsive.',
      status: 'In Progress',
      priority: 'Medium',
      project: secondProject._id,
      assignedTo: designer._id,
      createdBy: admin._id
    },
    {
      title: 'Viết tài liệu API',
      description: 'Bổ sung OpenAPI JSON và trang tài liệu.',
      status: 'Done',
      priority: 'Low',
      project: secondProject._id,
      assignedTo: manager._id,
      createdBy: admin._id
    }
  ]);

  await Comment.create([
    { task: tasks[1]._id, author: manager._id, content: 'Ưu tiên hoàn thiện kiểm tra dữ liệu và phản hồi lỗi trước.' },
    { task: tasks[1]._id, author: member._id, content: 'Đã xong phần cập nhật công việc, đang kiểm tra phân quyền.' },
    { task: tasks[2]._id, author: designer._id, content: 'Sẽ gom các thẻ thống kê thành bố cục mới.' }
  ]);

  await Activity.create([
    { actor: manager._id, action: 'project.created', entityType: 'Project', entityId: project._id, project: project._id, message: 'Quản lý Demo đã tạo dự án "Dự án TaskFlow"' },
    { actor: manager._id, action: 'task.created', entityType: 'Task', entityId: tasks[0]._id, project: project._id, task: tasks[0]._id, message: 'Quản lý Demo đã tạo công việc "Thiết kế API Auth JWT"' },
    { actor: member._id, action: 'task.updated', entityType: 'Task', entityId: tasks[0]._id, project: project._id, task: tasks[0]._id, message: 'Thành viên Demo đã chuyển công việc "Thiết kế API Auth JWT" sang Hoàn thành' },
    { actor: admin._id, action: 'project.created', entityType: 'Project', entityId: secondProject._id, project: secondProject._id, message: 'Quản trị viên Demo đã tạo dự án "Thiết kế lại website"' },
    { actor: designer._id, action: 'comment.created', entityType: 'Comment', project: project._id, task: tasks[2]._id, message: 'Thiết kế Demo đã bình luận trong công việc "Giao diện tổng quan React"' }
  ]);

  console.log('Đã tạo dữ liệu demo.');
  console.table([
    { vaiTro: 'Admin', email: admin.email, matKhau: '123456' },
    { vaiTro: 'Manager', email: manager.email, matKhau: '123456' },
    { vaiTro: 'Member', email: member.email, matKhau: '123456' },
    { vaiTro: 'Member', email: designer.email, matKhau: '123456' }
  ]);
  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
