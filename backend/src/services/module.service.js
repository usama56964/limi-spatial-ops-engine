const modulesRepository = require("../repositories/modules.repository");
const riskService = require("./risk.service");
const {
  validateCreateModulePayload,
  validateUpdateModulePayload
} = require("../validators/module.validator");
const AppError = require("../utils/appError");

function validateUuid(id) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(String(id))) {
    throw new AppError("Invalid module id", 400);
  }
}

async function getModules() {
  const modules = await modulesRepository.findAll();
  return riskService.enrichModulesWithRisk(modules);
}

async function getAtRiskModules() {
  const modules = await modulesRepository.findAll();
  return riskService.getAtRiskModules(modules);
}

async function getModuleById(id) {
  validateUuid(id);

  const moduleItem = await modulesRepository.findById(id);

  if (!moduleItem) {
    throw new AppError("Module not found", 404);
  }

  return riskService.enrichModuleWithRisk(moduleItem);
}

async function createModule(payload) {
  const validatedData = validateCreateModulePayload(payload);

  const existingModule = await modulesRepository.findByModuleCode(
    validatedData.module_code
  );

  if (existingModule) {
    throw new AppError("Module code already exists", 409);
  }

  const derivedStatus = riskService.determineModuleStatusFromCoreFields(
    validatedData
  );

  const createdModule = await modulesRepository.create({
    ...validatedData,
    status: derivedStatus
  });

  const createdWithContext = await modulesRepository.findById(createdModule.id);
  return riskService.enrichModuleWithRisk(createdWithContext);
}

async function updateModule(id, payload) {
  validateUuid(id);

  const validatedData = validateUpdateModulePayload(payload);

  const existingModule = await modulesRepository.findById(id);

  if (!existingModule) {
    throw new AppError("Module not found", 404);
  }

  if (
    validatedData.module_code &&
    validatedData.module_code !== existingModule.module_code
  ) {
    const moduleWithSameCode = await modulesRepository.findByModuleCode(
      validatedData.module_code
    );

    if (moduleWithSameCode && moduleWithSameCode.id !== id) {
      throw new AppError("Module code already exists", 409);
    }
  }

  const mergedFieldsForStatus = {
    last_checked_at: Object.prototype.hasOwnProperty.call(
      validatedData,
      "last_checked_at"
    )
      ? validatedData.last_checked_at
      : existingModule.last_checked_at,
    error_count: Object.prototype.hasOwnProperty.call(validatedData, "error_count")
      ? validatedData.error_count
      : existingModule.error_count
  };

  const derivedStatus =
    riskService.determineModuleStatusFromCoreFields(mergedFieldsForStatus);

  await modulesRepository.updateById(id, {
    ...validatedData,
    status: derivedStatus
  });

  const updatedWithContext = await modulesRepository.findById(id);
  return riskService.enrichModuleWithRisk(updatedWithContext);
}

module.exports = {
  getModules,
  getAtRiskModules,
  getModuleById,
  createModule,
  updateModule
};