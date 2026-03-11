const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");
const aiContentRepository = require("../repositories/aiContent.repository");

function validateUuid(value, fieldName = "id") {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(String(value))) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
}

function serializeAiContent(record) {
  return {
    id: record.id,
    maintenanceLogId: record.maintenance_log_id,
    moduleId: record.module_id,
    moduleCode: record.module_code,
    moduleName: record.module_name,
    moduleLocation: record.module_location,
    rawLog: record.raw_log,
    temperature: record.temperature,
    fanRpm: record.fan_rpm,
    errorCountSnapshot: record.error_count_snapshot,
    maintenanceStatus: record.maintenance_status,
    checkedBy: record.checked_by,
    maintenanceCreatedAt: record.maintenance_created_at,
    summary: record.summary,
    priorityLabel: record.priority_label,
    hashtag: record.hashtag,
    modelName: record.model_name,
    createdAt: record.created_at,
    updatedAt: record.updated_at
  };
}

const getAiContentByMaintenanceLogId = asyncHandler(async (req, res) => {
  const { maintenanceLogId } = req.params;

  validateUuid(maintenanceLogId, "maintenance log id");

  const record = await aiContentRepository.findByMaintenanceLogId(
    maintenanceLogId
  );

  if (!record) {
    throw new AppError("AI content not found for this maintenance log", 404);
  }

  res.status(200).json({
    success: true,
    message: "AI content fetched successfully",
    data: serializeAiContent(record)
  });
});

module.exports = {
  getAiContentByMaintenanceLogId
};