//src/middleware/index.js
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const env = require("../config/env");

function applyGlobalMiddlewares(app) {
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }

        if (env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }

        const error = new Error("Origin not allowed by CORS");
        error.statusCode = 403;
        return callback(error);
      },
      credentials: true
    })
  );

  app.use(compression());

  app.use(
    express.json({
      limit: "1mb"
    })
  );

  app.use(
    express.urlencoded({
      extended: true,
      limit: "1mb"
    })
  );

  if (!env.isTest) {
    app.use(morgan(env.isProduction ? "combined" : "dev"));
  }

  app.use(
    rateLimit({
      windowMs: env.rateLimitWindowMs,
      max: env.rateLimitMax,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: "Too many requests, please try again later."
      },
      skip: (req) => req.path === "/api/health"
    })
  );
}

module.exports = {
  applyGlobalMiddlewares
};