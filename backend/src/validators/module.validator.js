const AppError = require("../utils/appError");

const ALLOWED_STATUSES = ["HEALTHY", "SERVICE_DUE", "URGENT"];

function isValidIsoDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : value;
}

function validateStatus(status) {
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new AppError(
      `Status must be one of: ${ALLOWED_STATUSES.join(", ")}`,
      400
    );
  }
}

function validateModuleCode(value) {
  if (!value || typeof value !== "string") {
    throw new AppError("module_code is required", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 2 || trimmed.length > 80) {
    throw new AppError("module_code must be between 2 and 80 characters", 400);
  }

  return trimmed;
}

function validateName(value) {
  if (!value || typeof value !== "string") {
    throw new AppError("name is required", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 2 || trimmed.length > 150) {
    throw new AppError("name must be between 2 and 150 characters", 400);
  }

  return trimmed;
}

function validateLocation(value) {
  if (!value || typeof value !== "string") {
    throw new AppError("location is required", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 2 || trimmed.length > 255) {
    throw new AppError("location must be between 2 and 255 characters", 400);
  }

  return trimmed;
}

function validateErrorCount(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new AppError("error_count must be a non-negative integer", 400);
  }

  return parsed;
}

function validateLastCheckedAt(value) {
  if (value === undefined) {
    return null;
  }

  if (value === null || value === "") {
    return null;
  }

  if (!isValidIsoDate(value)) {
    throw new AppError("last_checked_at must be a valid ISO date string", 400);
  }

  return new Date(value).toISOString();
}

function validateCreateModulePayload(payload) {
  const module_code = validateModuleCode(payload.module_code);
  const name = validateName(payload.name);
  const location = validateLocation(payload.location);

  const status = normalizeString(payload.status || "HEALTHY");
  validateStatus(status);

  const last_checked_at = validateLastCheckedAt(payload.last_checked_at);
  const error_count = validateErrorCount(payload.error_count);

  return {
    module_code,
    name,
    location,
    status,
    last_checked_at,
    error_count
  };
}

function validateUpdateModulePayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new AppError("Invalid request body", 400);
  }

  const result = {};

  if (Object.prototype.hasOwnProperty.call(payload, "module_code")) {
    result.module_code = validateModuleCode(payload.module_code);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "name")) {
    result.name = validateName(payload.name);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "location")) {
    result.location = validateLocation(payload.location);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "status")) {
    const status = normalizeString(payload.status);
    validateStatus(status);
    result.status = status;
  }

  if (Object.prototype.hasOwnProperty.call(payload, "last_checked_at")) {
    result.last_checked_at = validateLastCheckedAt(payload.last_checked_at);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "error_count")) {
    result.error_count = validateErrorCount(payload.error_count);
  }

  if (Object.keys(result).length === 0) {
    throw new AppError("At least one field is required for update", 400);
  }

  return result;
}

module.exports = {
  validateCreateModulePayload,
  validateUpdateModulePayload
};