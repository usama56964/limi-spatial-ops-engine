const { query } = require("../db/pool");

function run(dbOrNull, sql, params = []) {
  if (dbOrNull && typeof dbOrNull.query === "function") {
    return dbOrNull.query(sql, params);
  }

  return query(sql, params);
}

async function findUserByEmail(email, db = null) {
  const sql = `
    SELECT
      id,
      full_name,
      email,
      is_active
    FROM users
    WHERE LOWER(email) = LOWER($1)
    LIMIT 1
  `;

  const result = await run(db, sql, [email]);
  return result.rows[0] || null;
}

async function invalidateActiveTokensForUser(userId, db = null) {
  const sql = `
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE user_id = $1
      AND used_at IS NULL
      AND expires_at > NOW()
  `;

  await run(db, sql, [userId]);
}

async function createResetToken({ userId, tokenHash, expiresAt }, db = null) {
  const sql = `
    INSERT INTO password_reset_tokens (
      user_id,
      token_hash,
      expires_at,
      created_at
    )
    VALUES ($1, $2, $3, NOW())
    RETURNING id, user_id, token_hash, expires_at, used_at, created_at
  `;

  const result = await run(db, sql, [userId, tokenHash, expiresAt]);
  return result.rows[0];
}

async function findValidTokenByHash(tokenHash, db = null, options = {}) {
  const lockClause = options.forUpdate ? "FOR UPDATE" : "";

  const sql = `
    SELECT
      id,
      user_id,
      token_hash,
      expires_at,
      used_at,
      created_at
    FROM password_reset_tokens
    WHERE token_hash = $1
      AND used_at IS NULL
      AND expires_at > NOW()
    LIMIT 1
    ${lockClause}
  `;

  const result = await run(db, sql, [tokenHash]);
  return result.rows[0] || null;
}

async function updateUserPassword(userId, passwordHash, db = null) {
  const sql = `
    UPDATE users
    SET password_hash = $2,
        updated_at = NOW()
    WHERE id = $1
    RETURNING id
  `;

  const result = await run(db, sql, [userId, passwordHash]);
  return result.rows[0] || null;
}

async function markTokenAsUsed(tokenId, db = null) {
  const sql = `
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE id = $1
      AND used_at IS NULL
    RETURNING id
  `;

  const result = await run(db, sql, [tokenId]);
  return result.rows[0] || null;
}

async function invalidateOtherActiveTokensForUser(userId, usedTokenId, db = null) {
  const sql = `
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE user_id = $1
      AND id <> $2
      AND used_at IS NULL
      AND expires_at > NOW()
  `;

  await run(db, sql, [userId, usedTokenId]);
}

module.exports = {
  findUserByEmail,
  invalidateActiveTokensForUser,
  createResetToken,
  findValidTokenByHash,
  updateUserPassword,
  markTokenAsUsed,
  invalidateOtherActiveTokensForUser
};