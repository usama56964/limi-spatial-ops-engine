const { Router } = require("express");
const moduleController = require("../controllers/module.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const { ROLES } = require("../constants/roles");

const router = Router();

router.use(protect);

router.get(
  "/at-risk",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  moduleController.getAtRiskModules
);

router.get(
  "/",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  moduleController.getModules
);

router.get(
  "/:id",
  authorize(ROLES.MANAGER, ROLES.TECHNICIAN),
  moduleController.getModuleById
);

router.post(
  "/",
  authorize(ROLES.MANAGER),
  moduleController.createModule
);

router.patch(
  "/:id",
  authorize(ROLES.MANAGER),
  moduleController.updateModule
);

module.exports = router;