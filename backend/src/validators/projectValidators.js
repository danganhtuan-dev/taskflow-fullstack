const { body } = require('express-validator');

const createProjectRules = [
  body('name').trim().isLength({ min: 2 }).withMessage('Tên dự án tối thiểu 2 ký tự.'),
  body('description').optional().trim(),
  body('status').optional().isIn(['Active', 'Completed', 'Archived']).withMessage('Trạng thái dự án không hợp lệ.'),
  body('members').optional().isArray().withMessage('Danh sách thành viên không hợp lệ.'),
  body('members.*').optional().isMongoId().withMessage('Mã thành viên không hợp lệ.')
];

const updateProjectRules = [
  body('name').optional().trim().isLength({ min: 2 }).withMessage('Tên dự án tối thiểu 2 ký tự.'),
  body('description').optional().trim(),
  body('status').optional().isIn(['Active', 'Completed', 'Archived']).withMessage('Trạng thái dự án không hợp lệ.'),
  body('members').optional().isArray().withMessage('Danh sách thành viên không hợp lệ.'),
  body('members.*').optional().isMongoId().withMessage('Mã thành viên không hợp lệ.')
];

const memberProjectRules = [
  body('userId').isMongoId().withMessage('Mã người dùng không hợp lệ.')
];

module.exports = { createProjectRules, updateProjectRules, memberProjectRules };
