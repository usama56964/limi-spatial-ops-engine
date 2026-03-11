const { query } = require("../db/pool");

function run(dbOrNull, sql, params = []) {
  if (dbOrNull && typeof dbOrNull.query === "function") {
    return dbOrNull.query(sql, params);
  }

  return query(sql, params);
}

async function findAll(db = null) {
  const sql = `
    SELECT
      ml.id,
      ml.module_id,
      m.module_code,
      m.name AS module_name,
      m.location AS module_location,
      ml.raw_log,
      ml.temperature,
      ml.fan_rpm,
      ml.error_count_snapshot,
      ml.maintenance_status,
      ml.checked_by,
      u.full_name AS checked_by_name,
      u.email AS checked_by_email,
      ml.created_at
    FROM maintenance_logs ml
    JOIN modules m ON m.id = ml.module_id
    LEFT JOIN users u ON u.id = ml.checked_by
    ORDER BY ml.created_at DESC
  `;

  const result = await run(db, sql);
  return result.rows;
}

async function findById(id, db = null) {
  const sql = `
    SELECT
      ml.id,
      ml.module_id,
      m.module_code,
      m.name AS module_name,
      m.location AS module_location,
      ml.raw_log,
      ml.temperature,
      ml.fan_rpm,
      ml.error_count_snapshot,
      ml.maintenance_status,
      ml.checked_by,
      u.full_name AS checked_by_name,
      u.email AS checked_by_email,
      ml.created_at
    FROM maintenance_logs ml
    JOIN modules m ON m.id = ml.module_id
    LEFT JOIN users u ON u.id = ml.checked_by
    WHERE ml.id = $1
    LIMIT 1
  `;

  const result = await run(db, sql, [id]);
  return result.rows[0] || null;
}

async function create(data, db = null) {
  const sql = `
    INSERT INTO maintenance_logs (
      module_id,
      raw_log,
      temperature,
      fan_rpm,
      error_count_snapshot,
      maintenance_status,
      checked_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING
      id,
      module_id,
      raw_log,
      temperature,
      fan_rpm,
      error_count_snapshot,
      maintenance_status,
      checked_by,
      created_at
  `;

  const params = [
    data.module_id,
    data.raw_log,
    data.temperature,
    data.fan_rpm,
    data.error_count_snapshot,
    data.maintenance_status,
    data.checked_by
  ];

  const result = await run(db, sql, params);
  return result.rows[0];
}

async function updateModuleMaintenanceState(
  { moduleId, lastCheckedAt, errorCount, status },
  db = null
) {
  const sql = `
    UPDATE modules
    SET
      last_checked_at = $2,
      error_count = $3,
      status = $4,
      updated_at = NOW()
    WHERE id = $1
    RETURNING
      id,
      module_code,
      name,
      location,
      status,
      last_checked_at,
      error_count,
      created_at,
      updated_at
  `;

  const result = await run(db, sql, [
    moduleId,
    lastCheckedAt,
    errorCount,
    status
  ]);

  return result.rows[0] || null;
}

module.exports = {
  findAll,
  findById,
  create,
  updateModuleMaintenanceState
};