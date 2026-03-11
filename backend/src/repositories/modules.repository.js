//src/repositories/modules.repository.js
const { query } = require("../db/pool");

const MODULE_SELECT = `
  SELECT
    m.id,
    m.module_code,
    m.name,
    m.location,
    m.status,
    m.last_checked_at,
    m.error_count,
    m.created_at,
    m.updated_at,
    lm.id AS latest_maintenance_log_id,
    lm.fan_rpm AS latest_fan_rpm,
    lm.created_at AS latest_maintenance_checked_at,
    lm.maintenance_status AS latest_maintenance_status
  FROM modules m
  LEFT JOIN LATERAL (
    SELECT
      ml.id,
      ml.fan_rpm,
      ml.created_at,
      ml.maintenance_status
    FROM maintenance_logs ml
    WHERE ml.module_id = m.id
    ORDER BY ml.created_at DESC
    LIMIT 1
  ) lm ON TRUE
`;

async function findAll() {
  const sql = `
    ${MODULE_SELECT}
    ORDER BY m.created_at DESC
  `;

  const result = await query(sql);
  return result.rows;
}

async function findById(id) {
  const sql = `
    ${MODULE_SELECT}
    WHERE m.id = $1
    LIMIT 1
  `;

  const result = await query(sql, [id]);
  return result.rows[0] || null;
}

async function findByModuleCode(moduleCode) {
  const sql = `
    SELECT
      id,
      module_code,
      name,
      location,
      status,
      last_checked_at,
      error_count,
      created_at,
      updated_at
    FROM modules
    WHERE LOWER(module_code) = LOWER($1)
    LIMIT 1
  `;

  const result = await query(sql, [moduleCode]);
  return result.rows[0] || null;
}

async function create(data) {
  const sql = `
    INSERT INTO modules (
      module_code,
      name,
      location,
      status,
      last_checked_at,
      error_count
    )
    VALUES ($1, $2, $3, $4, $5, $6)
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

  const params = [
    data.module_code,
    data.name,
    data.location,
    data.status,
    data.last_checked_at,
    data.error_count
  ];

  const result = await query(sql, params);
  return result.rows[0];
}

async function updateById(id, data) {
  const fields = [];
  const values = [];
  let index = 1;

  if (Object.prototype.hasOwnProperty.call(data, "module_code")) {
    fields.push(`module_code = $${index++}`);
    values.push(data.module_code);
  }

  if (Object.prototype.hasOwnProperty.call(data, "name")) {
    fields.push(`name = $${index++}`);
    values.push(data.name);
  }

  if (Object.prototype.hasOwnProperty.call(data, "location")) {
    fields.push(`location = $${index++}`);
    values.push(data.location);
  }

  if (Object.prototype.hasOwnProperty.call(data, "status")) {
    fields.push(`status = $${index++}`);
    values.push(data.status);
  }

  if (Object.prototype.hasOwnProperty.call(data, "last_checked_at")) {
    fields.push(`last_checked_at = $${index++}`);
    values.push(data.last_checked_at);
  }

  if (Object.prototype.hasOwnProperty.call(data, "error_count")) {
    fields.push(`error_count = $${index++}`);
    values.push(data.error_count);
  }

  fields.push(`updated_at = NOW()`);

  const sql = `
    UPDATE modules
    SET ${fields.join(", ")}
    WHERE id = $${index}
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

  values.push(id);

  const result = await query(sql, values);
  return result.rows[0] || null;
}

module.exports = {
  findAll,
  findById,
  findByModuleCode,
  create,
  updateById
};