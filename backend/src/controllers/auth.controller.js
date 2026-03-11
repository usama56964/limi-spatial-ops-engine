
const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/auth.service");
const passwordResetService = require("../services/passwordReset.service");

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  const result = await authService.login(email, password);

  res.status(200).json({
    success: true,
    message: "Login successful",
    ...result
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};

  await passwordResetService.requestPasswordReset(email);

  res.status(200).json({
    success: true,
    message: "If the email exists, a password reset link has been sent."
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body || {};

  await passwordResetService.resetPassword({
    token,
    password,
    confirmPassword
  });

  res.status(200).json({
    success: true,
    message: "Password reset successful"
  });
});

module.exports = {
  login,
  getMe,
  forgotPassword,
  resetPassword
};