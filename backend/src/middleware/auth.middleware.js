//src/middleware/auth.middleware.js

const usersRepository = require("../repositories/users.repository");
const AppError = require("../utils/appError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/jwt");

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    throw new AppError("Authorization token is required", 401);
  }

  const token = authHeader.split(" ")[1]?.trim();

  if (!token) {
    throw new AppError("Authorization token is required", 401);
  }

  let decoded;

  try {
    decoded = verifyToken(token);
  } catch (error) {
    throw new AppError("Invalid or expired token", 401);
  }

  const userId = decoded.sub;

  if (!userId) {
    throw new AppError("Invalid token payload", 401);
  }

  const user = await usersRepository.findById(userId);

  if (!user || !user.is_active) {
    throw new AppError("User not found or inactive", 401);
  }

  req.user = {
    ...user,
    role: String(user.role || "").toUpperCase()
  };

  next();
});

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const userRole = String(req.user.role || "").toUpperCase();
    const normalizedAllowedRoles = allowedRoles.map((role) =>
      String(role || "").toUpperCase()
    );

    if (!normalizedAllowedRoles.includes(userRole)) {
      return next(new AppError("Forbidden", 403));
    }

    return next();
  };
}

module.exports = {
  protect,
  authorize
};