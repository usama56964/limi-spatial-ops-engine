const { query } = require("../db/pool");

function run(dbOrNull, sql, params = []) {
  if (dbOrNull && typeof dbOrNull.query === "function") {
    return dbOrNull.query(sql, params);
  }

  return query(sql, params);
}

async function createOrUpdate(data, db = null) {
  const sql = `
    INSERT INTO ai_content (
      maintenance_log_id,
      summary,
      priority_label,
      hashtag,
      model_name,
      created_at,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    ON CONFLICT (maintenance_log_id)
    DO UPDATE SET
      summary = EXCLUDED.summary,
      priority_label = EXCLUDED.priority_label,
      hashtag = EXCLUDED.hashtag,
      model_name = EXCLUDED.model_name,
      updated_at = NOW()
    RETURNING
      id,
      maintenance_log_id,
      summary,
      priority_label,
      hashtag,
      model_name,
      created_at,
      updated_at
  `;

  const params = [
    data.maintenance_log_id,
    data.summary,
    data.priority_label,
    data.hashtag,
    data.model_name
  ];

  const result = await run(db, sql, params);
  return result.rows[0] || null;
}

async function findByMaintenanceLogId(maintenanceLogId, db = null) {
  const sql = `
    SELECT
      ac.id,
      ac.maintenance_log_id,
      ac.summary,
      ac.priority_label,
      ac.hashtag,
      ac.model_name,
      ac.created_at,
      ac.updated_at,
      ml.module_id,
      ml.raw_log,
      ml.temperature,
      ml.fan_rpm,
      ml.error_count_snapshot,
      ml.maintenance_status,
      ml.checked_by,
      ml.created_at AS maintenance_created_at,
      m.module_code,
      m.name AS module_name,
      m.location AS module_location
    FROM ai_content ac
    JOIN maintenance_logs ml
      ON ml.id = ac.maintenance_log_id
    JOIN modules m
      ON m.id = ml.module_id
    WHERE ac.maintenance_log_id = $1
    LIMIT 1
  `;

  const result = await run(db, sql, [maintenanceLogId]);
  return result.rows[0] || null;
}

module.exports = {
  createOrUpdate,
  findByMaintenanceLogId
};