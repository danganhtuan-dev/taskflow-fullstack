const { body } = require('express-validator');

const commentRules = [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Bình luận phải có từ 1 đến 1000 ký tự.')
];

module.exports = { commentRules };
