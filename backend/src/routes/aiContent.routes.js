const { Router } = require("express");
const { protect, authorize } = require("../middleware/auth.middleware");
const { ROLES } = require("../constants/roles");
const aiContentController = require("../controllers/aiContent.controller");

const router = Router();

router.use(protect);

router.get(
  "/:maintenanceLogId",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  aiContentController.getAiContentByMaintenanceLogId
);

module.exports = router;