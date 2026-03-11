const asyncHandler = require("../utils/asyncHandler");
const maintenanceService = require("../services/maintenance.service");

const createMaintenanceLog = asyncHandler(async (req, res) => {
  const result = await maintenanceService.createMaintenanceLog({
    payload: req.body || {},
    authenticatedUser: req.user
  });

  res.status(201).json({
    success: true,
    message: "Maintenance log created successfully",
    data: result
  });
});

const getMaintenanceLogs = asyncHandler(async (req, res) => {
  const logs = await maintenanceService.getMaintenanceLogs();

  res.status(200).json({
    success: true,
    message: "Maintenance logs fetched successfully",
    data: logs
  });
});

const getMaintenanceLogById = asyncHandler(async (req, res) => {
  const log = await maintenanceService.getMaintenanceLogById(req.params.id);

  res.status(200).json({
    success: true,
    message: "Maintenance log fetched successfully",
    data: log
  });
});

module.exports = {
  createMaintenanceLog,
  getMaintenanceLogs,
  getMaintenanceLogById
};