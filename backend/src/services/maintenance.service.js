
// src/services/maintenance.service.js

const { getClient } = require("../db/pool");
const AppError = require("../utils/appError");
const maintenanceRepository = require("../repositories/maintenance.repository");
const modulesRepository = require("../repositories/modules.repository");
const aiContentRepository = require("../repositories/aiContent.repository");
const riskService = require("./risk.service");
const aiService = require("./ai.service");
const {
  validateCreateMaintenancePayload
} = require("../validators/maintenance.validator");

function validateUuid(id, fieldName = "id") {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(String(id))) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
}

function serializeAiSummary(recordOrData) {
  if (!recordOrData) {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(recordOrData, "priority_label")) {
    return {
      summary: recordOrData.summary,
      priorityLabel: recordOrData.priority_label,
      hashtag: recordOrData.hashtag,
      modelName: recordOrData.model_name
    };
  }

  return {
    summary: recordOrData.summary,
    priorityLabel: recordOrData.priorityLabel,
    hashtag: recordOrData.hashtag,
    modelName: recordOrData.modelName
  };
}

async function getMaintenanceLogs() {
  return maintenanceRepository.findAll();
}

async function getMaintenanceLogById(id) {
  validateUuid(id, "maintenance log id");

  const log = await maintenanceRepository.findById(id);

  if (!log) {
    throw new AppError("Maintenance log not found", 404);
  }

  return log;
}

async function createMaintenanceLog({ payload, authenticatedUser }) {
  if (!authenticatedUser || !authenticatedUser.id) {
    throw new AppError("Unauthorized", 401);
  }

  const validatedData = validateCreateMaintenancePayload(payload);

  const existingModule = await modulesRepository.findById(validatedData.module_id);

  if (!existingModule) {
    throw new AppError("Module not found", 404);
  }

  const client = await getClient();

  try {
    await client.query("BEGIN");

    const createdLog = await maintenanceRepository.create(
      {
        ...validatedData,
        checked_by: authenticatedUser.id
      },
      client
    );

    const nextModuleState = {
      last_checked_at: createdLog.created_at,
      error_count: createdLog.error_count_snapshot,
      latest_fan_rpm: createdLog.fan_rpm
    };

    const evaluatedRisk = riskService.evaluateModuleRisk(nextModuleState);

    await maintenanceRepository.updateModuleMaintenanceState(
      {
        moduleId: validatedData.module_id,
        lastCheckedAt: createdLog.created_at,
        errorCount: createdLog.error_count_snapshot,
        status: evaluatedRisk.status
      },
      client
    );

    await client.query("COMMIT");

    const freshLog = await maintenanceRepository.findById(createdLog.id);
    const updatedModule = await modulesRepository.findById(validatedData.module_id);
    const enrichedModule = riskService.enrichModuleWithRisk(updatedModule);

    let aiSummary = null;
    let aiSummaryError = null;

    const aiResult = await aiService.maybeGenerateMaintenanceSummary({
      moduleId: enrichedModule.id,
      rawLog: freshLog.raw_log,
      temperature: freshLog.temperature,
      fanRpm: freshLog.fan_rpm,
      errorCount: freshLog.error_count_snapshot,
      location: enrichedModule.location,
      backendStatus: enrichedModule.status,
      riskReasons: enrichedModule.risk_reasons
    });

    if (aiResult.ok && aiResult.data) {
      aiSummary = serializeAiSummary(aiResult.data);

      try {
        const savedAiContent = await aiContentRepository.createOrUpdate({
          maintenance_log_id: freshLog.id,
          summary: aiResult.data.summary,
          priority_label: aiResult.data.priorityLabel,
          hashtag: aiResult.data.hashtag,
          model_name: aiResult.data.modelName
        });

        aiSummary = serializeAiSummary(savedAiContent);
      } catch (saveError) {
        console.error("AI content save failed:", saveError.message);
        aiSummaryError = `AI content save failed: ${saveError.message}`;
      }
    } else {
      aiSummaryError = aiResult.error;
    }

    return {
      maintenance_log: freshLog,
      module: enrichedModule,
      ai_summary: aiSummary,
      ai_summary_error: aiSummaryError
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  createMaintenanceLog,
  getMaintenanceLogs,
  getMaintenanceLogById
};