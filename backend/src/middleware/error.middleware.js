//src/middleware/error.middleware.js
const env = require("../config/env");

function errorMiddleware(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "SyntaxError" && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON payload";
  }

  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token has expired";
  }

  if (err.code === "23505") {
    statusCode = 409;
    message = "Duplicate resource already exists";
  }

  if (err.code === "23503") {
    statusCode = 409;
    message = "Operation violates a database relationship";
  }

  if (err.code === "23502") {
    statusCode = 400;
    message = "Missing required database field";
  }

  if (err.code === "22P02") {
    statusCode = 400;
    message = "Invalid ID or malformed input";
  }

  if (err.code === "ECONNREFUSED") {
    statusCode = 503;
    message = "Service temporarily unavailable";
  }

  const response = {
    success: false,
    message
  };

  if (env.isDevelopment) {
    response.error = {
      name: err.name,
      code: err.code || null,
      detail: err.detail || null
    };
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorMiddleware;