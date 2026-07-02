const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => {
  next(new ApiError(404, `Không tìm thấy route: ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi máy chủ.';
  let details = err.details || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Mã dữ liệu không hợp lệ.';
  }

  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'trường dữ liệu';
    message = `${field} đã tồn tại.`;
  }

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ.';
    details = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
  }

  const response = {
    success: false,
    message
  };

  if (details) response.details = details;
  if (process.env.NODE_ENV !== 'production') response.stack = err.stack;

  res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
