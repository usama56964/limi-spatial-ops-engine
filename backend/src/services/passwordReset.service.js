const env = require("../config/env");
const { getClient } = require("../db/pool");
const { hashPassword } = require("../utils/hash");
const { buildPasswordResetToken, hashToken } = require("../utils/tokens");
const { sendPasswordResetEmail } = require("../config/mailer");
const passwordResetRepository = require("../repositories/passwordReset.repository");
const AppError = require("../utils/appError");

const RESET_TOKEN_EXPIRES_MINUTES = Number(
  process.env.RESET_PASSWORD_EXPIRES_MINUTES || 15
);

function getResetBaseUrl() {
  return (
    process.env.FRONTEND_RESET_PASSWORD_URL ||
    `${env.appBaseUrl.replace(/\/+$/, "")}/reset-password`
  );
}

function buildResetUrl(rawToken) {
  const baseUrl = getResetBaseUrl();
  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}token=${encodeURIComponent(rawToken)}`;
}

function validatePassword(password, confirmPassword) {
  if (!password) {
    throw new AppError("Password is required", 400);
  }

  if (String(password).length < 8) {
    throw new AppError("Password must be at least 8 characters long", 400);
  }

  if (
    typeof confirmPassword !== "undefined" &&
    password !== confirmPassword
  ) {
    throw new AppError("Password and confirm password do not match", 400);
  }
}

async function requestPasswordReset(email) {
  if (!email) {
    throw new AppError("Email is required", 400);
  }

  const user = await passwordResetRepository.findUserByEmail(email);

  if (!user || !user.is_active) {
    return;
  }

  const { rawToken, tokenHash, expiresAt, expiresInMinutes } =
    buildPasswordResetToken({
      expiresInMinutes: RESET_TOKEN_EXPIRES_MINUTES
    });

  await passwordResetRepository.invalidateActiveTokensForUser(user.id);

  await passwordResetRepository.createResetToken({
    userId: user.id,
    tokenHash,
    expiresAt
  });

  const resetUrl = buildResetUrl(rawToken);

  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.full_name,
    resetUrl,
    expiresInMinutes
  });
}

async function resetPassword({ token, password, confirmPassword }) {
  if (!token) {
    throw new AppError("Reset token is required", 400);
  }

  validatePassword(password, confirmPassword);

  const tokenHash = hashToken(token);
  const newPasswordHash = await hashPassword(password);

  const client = await getClient();

  try {
    await client.query("BEGIN");

    const resetToken =
      await passwordResetRepository.findValidTokenByHash(tokenHash, client, {
        forUpdate: true
      });

    if (!resetToken) {
      throw new AppError("Invalid or expired reset token", 400);
    }

    await passwordResetRepository.updateUserPassword(
      resetToken.user_id,
      newPasswordHash,
      client
    );

    await passwordResetRepository.markTokenAsUsed(resetToken.id, client);

    await passwordResetRepository.invalidateOtherActiveTokensForUser(
      resetToken.user_id,
      resetToken.id,
      client
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  requestPasswordReset,
  resetPassword
};