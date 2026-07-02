const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sameId, hasId } = require('../utils/idUtils');

const getAccessibleProjectIds = async (user) => {
  if (user.role === 'Admin') return null;
  return Project.find({ $or: [{ owner: user._id }, { members: user._id }] }).distinct('_id');
};

const getAssignedTaskIds = async (user) => Task.find({ assignedTo: user._id }).distinct('_id');

const buildActivityScope = async (user) => {
  if (user.role === 'Admin') return {};

  if (user.role === 'Member') {
    const taskIds = await getAssignedTaskIds(user);
    return {
      $or: [
        { actor: user._id },
        { task: { $in: taskIds } }
      ]
    };
  }

  const projectIds = await getAccessibleProjectIds(user);
  return {
    $or: [
      { project: { $in: projectIds } },
      { actor: user._id }
    ]
  };
};

const canSeeActivity = async (activity, user) => {
  if (user.role === 'Admin') return true;

  const actorId = activity.actor?._id || activity.actor;
  if (actorId && sameId(actorId, user._id)) return true;

  if (user.role === 'Member') {
    const taskId = activity.task?._id || activity.task;
    if (!taskId) return false;
    const assignedTask = await Task.exists({ _id: taskId, assignedTo: user._id });
    return Boolean(assignedTask);
  }

  const projectId = activity.project?._id || activity.project;
  if (!projectId) return false;
  const accessibleProjectIds = await getAccessibleProjectIds(user);
  return hasId(accessibleProjectIds, projectId);
};

const activityPopulate = (query) => query
  .populate('actor', 'name email role')
  .populate('project', 'name status')
  .populate('task', 'title status priority');

const getActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const query = {};

  if (req.query.project) {
    if (!mongoose.isValidObjectId(req.query.project)) throw new ApiError(400, 'Mã dự án không hợp lệ.');
    query.project = req.query.project;
  }
  if (req.query.task) {
    if (!mongoose.isValidObjectId(req.query.task)) throw new ApiError(400, 'Mã công việc không hợp lệ.');
    query.task = req.query.task;
  }
  if (req.query.entityType) query.entityType = req.query.entityType;

  const scopedQuery = { ...query, ...(await buildActivityScope(req.user)) };

  const items = await activityPopulate(Activity.find(scopedQuery))
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json({ success: true, items });
});

const getActivityById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Mã hoạt động không hợp lệ.');

  const activity = await activityPopulate(Activity.findById(req.params.id));
  if (!activity) throw new ApiError(404, 'Không tìm thấy hoạt động.');

  const allowed = await canSeeActivity(activity, req.user);
  if (!allowed) throw new ApiError(403, 'Bạn không có quyền xem hoạt động này.');

  res.json({ success: true, activity });
});

const assertCanSeeTask = async (taskId, user) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Mã công việc không hợp lệ.');

  const task = await Task.findById(taskId).populate('project');
  if (!task) throw new ApiError(404, 'Không tìm thấy công việc.');

  if (user.role === 'Admin') return task;

  const project = task.project;
  const isOwner = sameId(project.owner, user._id);
  const isProjectManager = user.role === 'Manager' && (
    isOwner || hasId(project.members, user._id)
  );
  const isAssignee = task.assignedTo && sameId(task.assignedTo, user._id);

  if (!isProjectManager && !isAssignee) throw new ApiError(403, 'Bạn không có quyền truy cập công việc này.');
  return task;
};

module.exports = { getActivities, getActivityById, assertCanSeeTask, getAccessibleProjectIds, buildActivityScope };
