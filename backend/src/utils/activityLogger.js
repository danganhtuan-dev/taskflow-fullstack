const Activity = require('../models/Activity');

const logActivity = async ({ actor, action, entityType, entityId, project, task, message, metadata = {} }) => {
  try {
    return await Activity.create({
      actor,
      action,
      entityType,
      entityId,
      project: project || null,
      task: task || null,
      message,
      metadata
    });
  } catch (error) {
    console.error('Không thể ghi lịch sử hoạt động:', error.message);
    return null;
  }
};

module.exports = logActivity;
