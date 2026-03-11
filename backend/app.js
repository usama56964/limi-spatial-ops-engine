const express = require("express");

const { applyGlobalMiddlewares } = require("./src/middleware");
const apiRoutes = require("./src/routes");
const notFoundMiddleware = require("./src/middleware/notFound.middleware");
const errorMiddleware = require("./src/middleware/error.middleware");

const app = express();

applyGlobalMiddlewares(app);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Automated Spatial Ops & AI Content Engine API is running"
  });
});

app.use("/api", apiRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;