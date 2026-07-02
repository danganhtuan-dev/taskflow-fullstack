const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/activityLogger');
const { getIdString, sameId, hasId, toIdStrings } = require('../utils/idUtils');

const canAccessProject = (project, user) => {
  if (!project || !user) return false;
  if (user.role === 'Admin') return true;
  if (sameId(project.owner, user._id)) return true;
  return hasId(project.members, user._id);
};

const canManageProject = (project, user) => {
  if (user.role === 'Admin') return true;
  return user.role === 'Manager' && canAccessProject(project, user);
};

const normalizeMemberIds = (members = [], ownerId) => {
  const ids = toIdStrings(Array.isArray(members) ? members : []);
  if (ownerId) ids.push(getIdString(ownerId));
  return Array.from(new Set(ids.filter(Boolean)));
};

const assertValidUserId = (userId, label = 'Mã người dùng') => {
  if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, `${label} không hợp lệ.`);
};

const validateActiveMembers = async (memberIds = []) => {
  const ids = Array.from(new Set(toIdStrings(memberIds)));
  ids.forEach((id) => assertValidUserId(id, 'Mã thành viên'));

  if (!ids.length) return [];

  const users = await User.find({ _id: { $in: ids }, isActive: true }).select('_id name email role isActive');
  if (users.length !== ids.length) {
    throw new ApiError(400, 'Một hoặc nhiều thành viên không hợp lệ hoặc đã ngừng hoạt động.');
  }

  return ids;
};

const populateProject = (project) => project.populate([
  { path: 'owner', select: 'name email role isActive' },
  { path: 'members', select: 'name email role isActive' }
]);

const unassignRemovedMembers = async (projectId, removedMemberIds = []) => {
  const ids = toIdStrings(removedMemberIds);
  if (!ids.length) return 0;

  const result = await Task.updateMany(
    { project: projectId, assignedTo: { $in: ids } },
    { $set: { assignedTo: null } }
  );

  return result.modifiedCount || 0;
};

const assertValidProjectId = (projectId) => {
  if (!mongoose.isValidObjectId(projectId)) throw new ApiError(400, 'Mã dự án không hợp lệ.');
};

const getProjects = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.status) query.status = req.query.status;
  if (req.query.search) query.name = { $regex: req.query.search, $options: 'i' };

  if (req.user.role !== 'Admin') {
    query.$or = [{ owner: req.user._id }, { members: req.user._id }];
  }

  const [items, total] = await Promise.all([
    Project.find(query)
      .populate('owner', 'name email role isActive')
      .populate('members', 'name email role isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Project.countDocuments(query)
  ]);

  res.json({ success: true, items, page, limit, total, pages: Math.ceil(total / limit) });
});

const createProject = asyncHandler(async (req, res) => {
  const members = normalizeMemberIds(req.body.members || [], req.user._id);
  await validateActiveMembers(members);

  const project = await Project.create({
    name: req.body.name,
    description: req.body.description || '',
    status: req.body.status || 'Active',
    owner: req.user._id,
    members
  });

  const populated = await populateProject(project);

  await logActivity({
    actor: req.user._id,
    action: 'project.created',
    entityType: 'Project',
    entityId: project._id,
    project: project._id,
    message: `${req.user.name} đã tạo dự án "${project.name}"`,
    metadata: { projectName: project.name, memberIds: members }
  });

  res.status(201).json({ success: true, project: populated });
});

const getProjectById = asyncHandler(async (req, res) => {
  assertValidProjectId(req.params.id);

  const project = await Project.findById(req.params.id)
    .populate('owner', 'name email role isActive')
    .populate('members', 'name email role isActive');

  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');
  if (!canAccessProject(project, req.user)) throw new ApiError(403, 'Bạn không có quyền truy cập dự án này.');

  res.json({ success: true, project });
});

const updateProject = asyncHandler(async (req, res) => {
  assertValidProjectId(req.params.id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');

  if (!canManageProject(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được cập nhật dự án này.');
  }

  const before = {
    name: project.name,
    description: project.description,
    status: project.status,
    members: toIdStrings(project.members)
  };

  ['name', 'description', 'status'].forEach((field) => {
    if (req.body[field] !== undefined) project[field] = req.body[field];
  });

  let unassignedTaskCount = 0;
  let removedMembers = [];
  if (req.body.members !== undefined) {
    const normalizedMembers = normalizeMemberIds(req.body.members, project.owner);
    await validateActiveMembers(normalizedMembers);
    removedMembers = before.members.filter((id) => !normalizedMembers.includes(id));
    project.members = normalizedMembers;
    unassignedTaskCount = await unassignRemovedMembers(project._id, removedMembers);
  }

  await project.save();
  const populated = await populateProject(project);

  await logActivity({
    actor: req.user._id,
    action: 'project.updated',
    entityType: 'Project',
    entityId: project._id,
    project: project._id,
    message: `${req.user.name} đã cập nhật dự án "${project.name}"`,
    metadata: {
      before,
      after: {
        name: project.name,
        description: project.description,
        status: project.status,
        members: toIdStrings(project.members)
      },
      removedMembers,
      unassignedTaskCount
    }
  });

  res.json({ success: true, project: populated });
});

const addProjectMember = asyncHandler(async (req, res) => {
  assertValidProjectId(req.params.id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');

  if (!canManageProject(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được thêm thành viên.');
  }

  const userId = req.body.userId || req.params.userId;
  assertValidUserId(userId);
  const member = await User.findById(userId).select('name email role isActive');
  if (!member || !member.isActive) throw new ApiError(400, 'Thành viên không hợp lệ hoặc đã ngừng hoạt động.');

  const alreadyMember = hasId(project.members, member._id);
  if (!alreadyMember) project.members.push(member._id);

  await project.save();
  const populated = await populateProject(project);

  await logActivity({
    actor: req.user._id,
    action: alreadyMember ? 'project.member.exists' : 'project.member.added',
    entityType: 'Project',
    entityId: project._id,
    project: project._id,
    message: alreadyMember
      ? `${member.name} đã có trong dự án "${project.name}"`
      : `${req.user.name} đã thêm ${member.name} vào dự án "${project.name}"`,
    metadata: { projectName: project.name, memberId: member._id, memberName: member.name }
  });

  res.json({ success: true, project: populated });
});

const removeProjectMember = asyncHandler(async (req, res) => {
  assertValidProjectId(req.params.id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');

  if (!canManageProject(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được xoá thành viên.');
  }

  const userId = req.body.userId || req.params.userId;
  assertValidUserId(userId);

  if (sameId(project.owner, userId)) {
    throw new ApiError(400, 'Không thể xoá chủ dự án khỏi danh sách thành viên.');
  }

  const member = await User.findById(userId).select('name email role');
  const existed = hasId(project.members, userId);
  project.members = project.members.filter((id) => !sameId(id, userId));
  const unassignedTaskCount = existed ? await unassignRemovedMembers(project._id, [userId]) : 0;

  await project.save();
  const populated = await populateProject(project);

  await logActivity({
    actor: req.user._id,
    action: existed ? 'project.member.removed' : 'project.member.not_found',
    entityType: 'Project',
    entityId: project._id,
    project: project._id,
    message: existed
      ? `${req.user.name} đã xoá ${member?.name || 'một thành viên'} khỏi dự án "${project.name}"`
      : `Không tìm thấy thành viên cần xoá trong dự án "${project.name}"`,
    metadata: { projectName: project.name, memberId: userId, memberName: member?.name, unassignedTaskCount }
  });

  res.json({ success: true, project: populated });
});

const deleteProject = asyncHandler(async (req, res) => {
  assertValidProjectId(req.params.id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Không tìm thấy dự án.');

  if (!canManageProject(project, req.user)) {
    throw new ApiError(403, 'Chỉ quản trị viên hoặc quản lý có quyền trong dự án mới được xoá dự án này.');
  }

  const taskIds = await Task.find({ project: project._id }).distinct('_id');
  if (taskIds.length) await Comment.deleteMany({ task: { $in: taskIds } });
  await Task.deleteMany({ project: project._id });

  await logActivity({
    actor: req.user._id,
    action: 'project.deleted',
    entityType: 'Project',
    entityId: project._id,
    project: project._id,
    message: `${req.user.name} đã xoá dự án "${project.name}"`,
    metadata: { projectName: project.name, deletedTaskCount: taskIds.length }
  });

  await project.deleteOne();
  res.json({ success: true, message: 'Đã xoá dự án và các công việc liên quan.' });
});

module.exports = {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  addProjectMember,
  removeProjectMember,
  deleteProject
};
