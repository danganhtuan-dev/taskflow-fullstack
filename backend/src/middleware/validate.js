const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new ApiError(400, 'Dữ liệu không hợp lệ.', errors.array()));
  }
  next();
};

module.exports = validate;
