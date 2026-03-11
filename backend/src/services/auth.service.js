const env = require("../config/env");
const usersRepository = require("../repositories/users.repository");
const AppError = require("../utils/appError");
const { comparePassword } = require("../utils/hash");
const { signAuthToken } = require("../utils/jwt");

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
    updated_at: user.updated_at
  };
}

async function login(email, password) {
  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await usersRepository.findAuthByEmail(email);

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.is_active) {
    throw new AppError("Account is inactive", 403);
  }

  const isPasswordValid = await comparePassword(password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signAuthToken(user);

  return {
    token,
    token_type: "Bearer",
    expires_in: env.jwtExpiresIn,
    user: sanitizeUser(user)
  };
}

module.exports = {
  login,
  sanitizeUser
};