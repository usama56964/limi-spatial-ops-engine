const jwt = require("jsonwebtoken");
const env = require("../config/env");

function signToken(payload, options = {}) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    ...options
  });
}

function signAuthToken(user) {
  return signToken({
    sub: user.id,
    email: user.email,
    role: user.role
  });
}

function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = {
  signToken,
  signAuthToken,
  verifyToken
};