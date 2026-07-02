const Comment = require('../models/Comment');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/activityLogger');
const { assertCanSeeTask } = require('./activityController');

const getTaskComments = asyncHandler(async (req, res) => {
  await assertCanSeeTask(req.params.taskId, req.user);

  const items = await Comment.find({ task: req.params.taskId })
    .populate('author', 'name email role')
    .sort({ createdAt: -1 });

  res.json({ success: true, items });
});

const createTaskComment = asyncHandler(async (req, res) => {
  const task = await assertCanSeeTask(req.params.taskId, req.user);

  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    content: req.body.content
  });

  await logActivity({
    actor: req.user._id,
    action: 'comment.created',
    entityType: 'Comment',
    entityId: comment._id,
    project: task.project._id,
    task: task._id,
    message: `${req.user.name} đã bình luận trong công việc "${task.title}"`
  });

  const populated = await comment.populate('author', 'name email role');
  res.status(201).json({ success: true, comment: populated });
});

module.exports = { getTaskComments, createTaskComment };
