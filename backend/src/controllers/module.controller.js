const asyncHandler = require("../utils/asyncHandler");
const moduleService = require("../services/module.service");

const getModules = asyncHandler(async (req, res) => {
  const modules = await moduleService.getModules();

  res.status(200).json({
    success: true,
    message: "Modules fetched successfully",
    data: modules
  });
});

const getAtRiskModules = asyncHandler(async (req, res) => {
  const modules = await moduleService.getAtRiskModules();

  res.status(200).json({
    success: true,
    message: "At-risk modules fetched successfully",
    data: modules
  });
});

const getModuleById = asyncHandler(async (req, res) => {
  const moduleItem = await moduleService.getModuleById(req.params.id);

  res.status(200).json({
    success: true,
    message: "Module fetched successfully",
    data: moduleItem
  });
});

const createModule = asyncHandler(async (req, res) => {
  const createdModule = await moduleService.createModule(req.body || {});

  res.status(201).json({
    success: true,
    message: "Module created successfully",
    data: createdModule
  });
});

const updateModule = asyncHandler(async (req, res) => {
  const updatedModule = await moduleService.updateModule(
    req.params.id,
    req.body || {}
  );

  res.status(200).json({
    success: true,
    message: "Module updated successfully",
    data: updatedModule
  });
});

module.exports = {
  getModules,
  getAtRiskModules,
  getModuleById,
  createModule,
  updateModule
};