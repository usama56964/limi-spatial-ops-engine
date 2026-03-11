const { query, closePool } = require("../db/pool");
const { hashPassword } = require("../utils/hash");
const { ROLES } = require("../constants/roles");

async function upsertUser({ fullName, email, password, role }) {
  const passwordHash = await hashPassword(password);

  const sql = `
    INSERT INTO users (full_name, email, password_hash, role, is_active)
    VALUES ($1, $2, $3, $4::user_role, TRUE)
    ON CONFLICT (email)
    DO UPDATE SET
      full_name = EXCLUDED.full_name,
      password_hash = EXCLUDED.password_hash,
      role = EXCLUDED.role,
      is_active = TRUE,
      updated_at = NOW()
    RETURNING id, full_name, email, role, is_active, created_at, updated_at
  `;

  const result = await query(sql, [fullName, email, passwordHash, role]);
  return result.rows[0];
}

async function main() {
  const manager = await upsertUser({
    fullName: "Limi Manager",
    email: "uk215797+manager@gmail.com",
    password: "manager123",
    role: ROLES.MANAGER
  });

  const technician = await upsertUser({
    fullName: "Limi Technician",
    email: "uk215797+technician@gmail.com",
    password: "technician123",
    role: ROLES.TECHNICIAN
  });

  console.log("Seeded users:");
  console.log(manager);
  console.log(technician);
}

main()
  .catch((error) => {
    console.error("Failed to seed users:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });