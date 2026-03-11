const crypto = require("crypto");

function generateRandomToken(byteLength = 32) {
  return crypto.randomBytes(byteLength).toString("hex");
}

function hashToken(token) {
  return crypto
    .createHash("sha256")
    .update(String(token))
    .digest("hex");
}

function buildPasswordResetToken({ expiresInMinutes = 15 } = {}) {
  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

  return {
    rawToken,
    tokenHash,
    expiresAt,
    expiresInMinutes
  };
}

module.exports = {
  generateRandomToken,
  hashToken,
  buildPasswordResetToken
};