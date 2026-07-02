const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/activityLogger');

const sanitizeUser = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
};

const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const query = {};

  if (req.query.role) query.role = req.query.role;
  if (req.query.isActive !== undefined && req.query.isActive !== '') {
    query.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    query.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [items, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query)
  ]);

  res.json({ success: true, items, page, limit, total, pages: Math.ceil(total / limit) });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');
  res.json({ success: true, user });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'Member', isActive = true } = req.body;

  if (!name || name.trim().length < 2) throw new ApiError(400, 'Tên tối thiểu 2 ký tự.');
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Email không đúng định dạng.');
  if (!password || password.length < 6) throw new ApiError(400, 'Mật khẩu tối thiểu 6 ký tự.');
  if (!['Admin', 'Manager', 'Member'].includes(role)) throw new ApiError(400, 'Vai trò không hợp lệ.');

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) throw new ApiError(409, 'Email đã tồn tại.');

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    role,
    isActive: Boolean(isActive)
  });

  await logActivity({
    actor: req.user._id,
    action: 'user.created',
    entityType: 'User',
    entityId: user._id,
    message: `${req.user.name} đã tạo người dùng "${user.name}"`
  });

  res.status(201).json({ success: true, user: sanitizeUser(user) });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');

  const { name, email, password, role, isActive } = req.body;

  if (name !== undefined) {
    if (!name || name.trim().length < 2) throw new ApiError(400, 'Tên tối thiểu 2 ký tự.');
    user.name = name.trim();
  }

  if (email !== undefined) {
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Email không đúng định dạng.');
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
    if (existingUser) throw new ApiError(409, 'Email đã tồn tại.');
    user.email = normalizedEmail;
  }

  if (password !== undefined && password !== '') {
    if (password.length < 6) throw new ApiError(400, 'Mật khẩu tối thiểu 6 ký tự.');
    user.password = password;
  }

  if (role !== undefined) {
    if (!['Admin', 'Manager', 'Member'].includes(role)) throw new ApiError(400, 'Vai trò không hợp lệ.');
    user.role = role;
  }

  if (isActive !== undefined) {
    if (String(user._id) === String(req.user._id) && isActive === false) {
      throw new ApiError(400, 'Không thể ngừng hoạt động chính tài khoản đang đăng nhập.');
    }
    user.isActive = Boolean(isActive);
  }

  await user.save();
  await logActivity({
    actor: req.user._id,
    action: 'user.updated',
    entityType: 'User',
    entityId: user._id,
    message: `${req.user.name} đã cập nhật người dùng "${user.name}"`
  });

  res.json({ success: true, user: sanitizeUser(user) });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'Không thể xoá chính tài khoản đang đăng nhập.');

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');

  await Project.updateMany(
    { owner: user._id },
    { $set: { owner: req.user._id }, $addToSet: { members: req.user._id } }
  );
  await Project.updateMany({ members: user._id }, { $pull: { members: user._id } });
  await Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } });

  await logActivity({
    actor: req.user._id,
    action: 'user.deleted',
    entityType: 'User',
    entityId: user._id,
    message: `${req.user.name} đã xoá người dùng "${user.name}"`,
    metadata: { deletedUserName: user.name, deletedUserEmail: user.email }
  });
  await user.deleteOne();

  res.json({ success: true, message: 'Đã xoá người dùng và cập nhật các dự án/công việc liên quan.' });
});

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser };
