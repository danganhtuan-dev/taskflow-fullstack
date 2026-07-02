const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/activityLogger');
const { sameId, hasId } = require('../utils/idUtils');

const canAccessProject = (project, user) => {
  if (!project || !user) return false;
  if (user.role === 'Admin') return true;
  if (sameId(project.owner, user._id)) return true;
  return hasId(project.members, user._id);
};

const canManageTask = (project, user) => {
  if (user.role === 'Admin') return true;
  return user.role === 'Manager' && canAccessProject(project, user);
};

const validateProjectAccess = async (projectId, user) => {
  if (!mongoose.isValidObjectId(projectId)) throw new ApiError(400, 'Mã dự án không hợp lệ.');
  const project = await Project.findById(projectId);
  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');
  if (!canAccessProject(project, user)) throw new ApiError(403, 'Bạn không có quyền truy cập dự án này.');
  return project;
};

const validateAssignee = async (assignedTo, project) => {
  if (!assignedTo) return;
  if (!mongoose.isValidObjectId(assignedTo)) throw new ApiError(400, 'Mã người được gán không hợp lệ.');

  const user = await User.findById(assignedTo);
  if (!user || !user.isActive) throw new ApiError(400, 'Người được gán không hợp lệ hoặc đã ngừng hoạt động.');

  const isMember = hasId(project.members, assignedTo);
  const isOwner = sameId(project.owner, assignedTo);
  if (!isMember && !isOwner) {
    throw new ApiError(400, 'Người được gán phải là thành viên của dự án.');
  }
};

const getProjectIdsForUser = async (user) => Project.find({
  $or: [{ owner: user._id }, { members: user._id }]
}).distinct('_id');

const applyRoleScope = async (query, user) => {
  if (user.role === 'Admin') return query;

  if (user.role === 'Member') {
    query.assignedTo = user._id;
    if (query.project && !mongoose.isValidObjectId(query.project)) {
      query.project = { $in: [] };
    }
    return query;
  }

  const projectIds = await getProjectIdsForUser(user);
  const allowedIds = projectIds.map((id) => id.toString());

  if (query.project) {
    if (!mongoose.isValidObjectId(query.project) || !allowedIds.includes(query.project.toString())) {
      query.project = { $in: [] };
    }
  } else {
    query.project = { $in: projectIds };
  }

  return query;
};

const getTasks = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const query = {};

  if (req.query.status) query.status = req.query.status;
  if (req.query.priority) query.priority = req.query.priority;
  if (req.query.assignedTo) {
    if (!mongoose.isValidObjectId(req.query.assignedTo)) throw new ApiError(400, 'Mã người được gán không hợp lệ.');
    query.assignedTo = req.query.assignedTo;
  }
  if (req.query.project) {
    if (!mongoose.isValidObjectId(req.query.project)) throw new ApiError(400, 'Mã dự án không hợp lệ.');
    query.project = req.query.project;
  }
  if (req.query.search) {
    query.$or = [
      { title: { $regex: req.query.search, $options: 'i' } },
      { description: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  await applyRoleScope(query, req.user);

  const [items, total] = await Promise.all([
    Task.find(query)
      .populate('project', 'name status')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(query)
  ]);

  res.json({ success: true, items, page, limit, total, pages: Math.ceil(total / limit) });
});

const createTask = asyncHandler(async (req, res) => {
  const project = await validateProjectAccess(req.body.project, req.user);
  if (!canManageTask(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được tạo công việc.');
  }

  await validateAssignee(req.body.assignedTo, project);

  const task = await Task.create({
    title: req.body.title,
    description: req.body.description || '',
    status: req.body.status || 'Todo',
    priority: req.body.priority || 'Medium',
    project: project._id,
    assignedTo: req.body.assignedTo || null,
    createdBy: req.user._id,
    dueDate: req.body.dueDate || null
  });

  const populated = await task.populate([
    { path: 'project', select: 'name status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' }
  ]);

  await logActivity({
    actor: req.user._id,
    action: 'task.created',
    entityType: 'Task',
    entityId: task._id,
    project: project._id,
    task: task._id,
    message: `${req.user.name} đã tạo công việc "${task.title}"`,
    metadata: { taskTitle: task.title }
  });

  res.status(201).json({ success: true, task: populated });
});

const getTaskById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Mã công việc không hợp lệ.');

  const task = await Task.findById(req.params.id)
    .populate('project')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  if (!task) throw new ApiError(404, 'Không tìm thấy công việc.');

  const isAssignee = task.assignedTo && sameId(task.assignedTo, req.user._id);
  const manager = canManageTask(task.project, req.user);
  if (!manager && !isAssignee) throw new ApiError(403, 'Bạn không có quyền truy cập công việc này.');

  res.json({ success: true, task });
});

const updateTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Mã công việc không hợp lệ.');

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Không tìm thấy công việc.');

  const currentProject = await validateProjectAccess(task.project, req.user);
  const isAssignee = task.assignedTo && sameId(task.assignedTo, req.user._id);
  const manager = canManageTask(currentProject, req.user);

  if (!manager && !isAssignee) {
    throw new ApiError(403, 'Chỉ quản trị viên, quản lý hoặc thành viên được gán mới được cập nhật công việc này.');
  }

  if (!manager) {
    const allowed = ['status'];
    Object.keys(req.body).forEach((field) => {
      if (!allowed.includes(field)) throw new ApiError(403, 'Thành viên chỉ được cập nhật trạng thái công việc.');
    });
  }

  let targetProject = currentProject;
  if (req.body.project !== undefined && !sameId(req.body.project, task.project)) {
    if (!manager) throw new ApiError(403, 'Thành viên không được chuyển công việc sang dự án khác.');
    targetProject = await validateProjectAccess(req.body.project, req.user);
    if (!canManageTask(targetProject, req.user)) {
      throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được chuyển công việc này.');
    }
    task.project = targetProject._id;
  }

  if (req.body.assignedTo !== undefined) await validateAssignee(req.body.assignedTo, targetProject);

  ['title', 'description', 'status', 'priority'].forEach((field) => {
    if (req.body[field] !== undefined) task[field] = req.body[field];
  });

  if (req.body.assignedTo !== undefined) task.assignedTo = req.body.assignedTo || null;
  if (req.body.dueDate !== undefined) task.dueDate = req.body.dueDate || null;

  await task.save();
  const populated = await task.populate([
    { path: 'project', select: 'name status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' }
  ]);

  await logActivity({
    actor: req.user._id,
    action: 'task.updated',
    entityType: 'Task',
    entityId: task._id,
    project: task.project,
    task: task._id,
    message: `${req.user.name} đã cập nhật công việc "${task.title}"`,
    metadata: { taskTitle: task.title, status: task.status, priority: task.priority }
  });

  res.json({ success: true, task: populated });
});

const deleteTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Mã công việc không hợp lệ.');

  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Không tìm thấy công việc.');

  const project = await validateProjectAccess(task.project, req.user);
  if (!canManageTask(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được xoá công việc này.');
  }

  await Comment.deleteMany({ task: task._id });

  await logActivity({
    actor: req.user._id,
    action: 'task.deleted',
    entityType: 'Task',
    entityId: task._id,
    project: task.project,
    task: task._id,
    message: `${req.user.name} đã xoá công việc "${task.title}"`,
    metadata: { taskTitle: task.title }
  });
  await task.deleteOne();
  res.json({ success: true, message: 'Đã xoá công việc.' });
});

module.exports = { getTasks, createTask, getTaskById, updateTask, deleteTask, canManageTask };
