const { query } = require("../db/pool");

async function findAuthByEmail(email) {
  const sql = `
    SELECT
      id,
      full_name,
      email,
      password_hash,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE LOWER(email) = LOWER($1)
    LIMIT 1
  `;

  const result = await query(sql, [email]);
  return result.rows[0] || null;
}

async function findById(userId) {
  const sql = `
    SELECT
      id,
      full_name,
      email,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE id = $1
    LIMIT 1
  `;

  const result = await query(sql, [userId]);
  return result.rows[0] || null;
}

module.exports = {
  findAuthByEmail,
  findById
};