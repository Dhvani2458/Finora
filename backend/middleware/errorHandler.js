const AppError = require('../utils/AppError');
const { sendError } = require('../utils/apiResponse');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) {
      message = 'An account with this email already exists.';
    } else if (fields.includes('name')) {
      message = 'A record with this name already exists.';
    } else if (fields.includes('month') && fields.includes('year')) {
      message = 'A budget for this category and month already exists.';
    } else {
      message = `Duplicate value for ${fields.join(', ') || 'field'}.`;
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 422;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || 'Validation failed';
  }

  // Payload too large
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Uploaded payload is too large.';
  }

  // Malformed JSON
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'production') {
    console.error('[Server Error]', err);
  } else if (statusCode >= 500) {
    console.error('[Server Error]', err.message);
    message = 'An unexpected server error occurred. Please try again later.';
  }

  return sendError(res, { statusCode, message, errors });
};

module.exports = { notFound, errorHandler };
