const AppError = require("../utils/appError");

const ALLOWED_MAINTENANCE_STATUSES = [
  "CHECKED",
  "SERVICE_REQUIRED",
  "URGENT_ACTION"
];

function isUuid(value) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  return uuidRegex.test(String(value));
}

function validateModuleId(value) {
  if (!value || !isUuid(value)) {
    throw new AppError("module_id must be a valid UUID", 400);
  }

  return value;
}

function validateRawLog(value) {
  if (!value || typeof value !== "string") {
    throw new AppError("raw_log is required", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 3) {
    throw new AppError("raw_log must be at least 3 characters long", 400);
  }

  return trimmed;
}

function validateTemperature(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new AppError("temperature must be a valid number", 400);
  }

  return parsed;
}

function validateFanRpm(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new AppError("fan_rpm must be a non-negative integer", 400);
  }

  return parsed;
}

function validateErrorCountSnapshot(value) {
  if (value === undefined || value === null || value === "") {
    throw new AppError("error_count_snapshot is required", 400);
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new AppError("error_count_snapshot must be a non-negative integer", 400);
  }

  return parsed;
}

function validateMaintenanceStatus(value) {
  if (!value || typeof value !== "string") {
    throw new AppError("maintenance_status is required", 400);
  }

  const normalized = value.trim().toUpperCase();

  if (!ALLOWED_MAINTENANCE_STATUSES.includes(normalized)) {
    throw new AppError(
      `maintenance_status must be one of: ${ALLOWED_MAINTENANCE_STATUSES.join(", ")}`,
      400
    );
  }

  return normalized;
}

function validateCreateMaintenancePayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new AppError("Invalid request body", 400);
  }

  return {
    module_id: validateModuleId(payload.module_id),
    raw_log: validateRawLog(payload.raw_log),
    temperature: validateTemperature(payload.temperature),
    fan_rpm: validateFanRpm(payload.fan_rpm),
    error_count_snapshot: validateErrorCountSnapshot(payload.error_count_snapshot),
    maintenance_status: validateMaintenanceStatus(payload.maintenance_status)
  };
}

module.exports = {
  validateCreateMaintenancePayload
};