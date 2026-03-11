const { Router } = require("express");
const maintenanceController = require("../controllers/maintenance.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const { ROLES } = require("../constants/roles");

const router = Router();

router.use(protect);

router.post(
  "/",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  maintenanceController.createMaintenanceLog
);

router.get(
  "/",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  maintenanceController.getMaintenanceLogs
);

router.get(
  "/:id",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  maintenanceController.getMaintenanceLogById
);

module.exports = router;