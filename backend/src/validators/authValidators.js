const { body } = require('express-validator');

const registerRules = [
  body('name').trim().isLength({ min: 2 }).withMessage('Tên tối thiểu 2 ký tự.'),
  body('email').isEmail().withMessage('Email không đúng định dạng.').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mật khẩu tối thiểu 6 ký tự.'),
  body('role').optional().isIn(['Admin', 'Manager', 'Member']).withMessage('Vai trò không hợp lệ.')
];

const loginRules = [
  body('email').isEmail().withMessage('Email không đúng định dạng.').normalizeEmail(),
  body('password').notEmpty().withMessage('Vui lòng nhập mật khẩu.')
];

module.exports = { registerRules, loginRules };
