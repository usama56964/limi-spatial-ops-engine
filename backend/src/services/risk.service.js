const { MODULE_STATUS, AT_RISK_STATUSES } = require("../constants/moduleStatus");
const { RISK_RULES } = require("../constants/riskRules");

function toDate(value) {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getServiceDueCutoff(now = new Date()) {
  return new Date(
    now.getTime() - RISK_RULES.SERVICE_DUE_AFTER_DAYS * 24 * 60 * 60 * 1000
  );
}

function isServiceDue(lastCheckedAt, now = new Date()) {
  const parsedDate = toDate(lastCheckedAt);

  if (!parsedDate) {
    return true;
  }

  return parsedDate < getServiceDueCutoff(now);
}

function isUrgentByErrorCount(errorCount) {
  const parsed = Number(errorCount || 0);
  return parsed >= RISK_RULES.URGENT_ERROR_COUNT_THRESHOLD;
}

function isUrgentByFanRpm(latestFanRpm) {
  if (latestFanRpm === null || typeof latestFanRpm === "undefined") {
    return false;
  }

  return Number(latestFanRpm) === RISK_RULES.FAN_RPM_URGENT_VALUE;
}

function determineModuleStatusFromCoreFields(module, now = new Date()) {
  if (isUrgentByErrorCount(module.error_count)) {
    return MODULE_STATUS.URGENT;
  }

  if (isServiceDue(module.last_checked_at, now)) {
    return MODULE_STATUS.SERVICE_DUE;
  }

  return MODULE_STATUS.HEALTHY;
}

function evaluateModuleRisk(module, now = new Date()) {
  const reasons = [];

  if (isUrgentByErrorCount(module.error_count)) {
    reasons.push(
      `error_count >= ${RISK_RULES.URGENT_ERROR_COUNT_THRESHOLD}`
    );
  }

  if (isUrgentByFanRpm(module.latest_fan_rpm)) {
    reasons.push("latest maintenance context shows fan_rpm = 0");
  }

  if (reasons.length > 0) {
    return {
      status: MODULE_STATUS.URGENT,
      reasons
    };
  }

  if (isServiceDue(module.last_checked_at, now)) {
    reasons.push(
      `last_checked_at older than ${RISK_RULES.SERVICE_DUE_AFTER_DAYS} days`
    );

    return {
      status: MODULE_STATUS.SERVICE_DUE,
      reasons
    };
  }

  return {
    status: MODULE_STATUS.HEALTHY,
    reasons
  };
}

function enrichModuleWithRisk(module, now = new Date()) {
  const evaluation = evaluateModuleRisk(module, now);

  return {
    ...module,
    stored_status: module.status,
    status: evaluation.status,
    risk_reasons: evaluation.reasons
  };
}

function enrichModulesWithRisk(modules, now = new Date()) {
  return modules.map((module) => enrichModuleWithRisk(module, now));
}

function getAtRiskModules(modules, now = new Date()) {
  return enrichModulesWithRisk(modules, now).filter((module) =>
    AT_RISK_STATUSES.includes(module.status)
  );
}

module.exports = {
  getServiceDueCutoff,
  isServiceDue,
  isUrgentByErrorCount,
  isUrgentByFanRpm,
  determineModuleStatusFromCoreFields,
  evaluateModuleRisk,
  enrichModuleWithRisk,
  enrichModulesWithRisk,
  getAtRiskModules
};