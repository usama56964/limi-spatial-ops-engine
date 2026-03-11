const { Router } = require("express");

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API root is working"
  });
});

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString()
  });
});

router.use("/auth", require("./auth.routes"));
router.use("/modules", require("./module.routes"));
router.use("/maintenance-logs", require("./maintenance.routes"));
router.use("/ai-content", require("./aiContent.routes"));
/*
  Future route mounts:

  router.use("/auth", require("../modules/auth/auth.routes"));
  router.use("/modules", require("../modules/modules/modules.routes"));
  router.use("/maintenance-logs", require("../modules/maintenanceLogs/maintenanceLogs.routes"));
  router.use("/ai-content", require("../modules/aiContent/aiContent.routes"));
*/

module.exports = router;