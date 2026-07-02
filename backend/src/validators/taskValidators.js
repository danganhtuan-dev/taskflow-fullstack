const { body } = require('express-validator');

const taskRules = [
  body('title').trim().isLength({ min: 2 }).withMessage('Tên công việc tối thiểu 2 ký tự.'),
  body('description').optional().trim(),
  body('status').optional().isIn(['Todo', 'In Progress', 'Done']).withMessage('Trạng thái công việc không hợp lệ.'),
  body('priority').optional().isIn(['Low', 'Medium', 'High']).withMessage('Mức ưu tiên không hợp lệ.'),
  body('project').isMongoId().withMessage('Vui lòng chọn dự án.'),
  body('assignedTo').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Người được gán không hợp lệ.'),
  body('dueDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Hạn hoàn thành không hợp lệ.')
];

const updateTaskRules = [
  body('title').optional().trim().isLength({ min: 2 }).withMessage('Tên công việc tối thiểu 2 ký tự.'),
  body('description').optional().trim(),
  body('status').optional().isIn(['Todo', 'In Progress', 'Done']).withMessage('Trạng thái công việc không hợp lệ.'),
  body('priority').optional().isIn(['Low', 'Medium', 'High']).withMessage('Mức ưu tiên không hợp lệ.'),
  body('project').optional().isMongoId().withMessage('Mã dự án không hợp lệ.'),
  body('assignedTo').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Người được gán không hợp lệ.'),
  body('dueDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Hạn hoàn thành không hợp lệ.')
];

module.exports = { taskRules, updateTaskRules };
