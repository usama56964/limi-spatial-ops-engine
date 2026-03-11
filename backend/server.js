const http = require("http");

const app = require("./app");
const env = require("./src/config/env");
const { testConnection, closePool } = require("./src/db/pool");
const { verifyMailerConnection } = require("./src/config/mailer");

let server;

async function startServer() {
  await testConnection();
  await verifyMailerConnection();

  server = http.createServer(app);

  server.listen(env.port, () => {
    console.log(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Starting graceful shutdown...`);

  try {
    if (server) {
      server.close(async () => {
        try {
          await closePool();
          console.log("HTTP server closed");
          process.exit(0);
        } catch (error) {
          console.error("Error while closing database pool:", error);
          process.exit(1);
        }
      });

      setTimeout(() => {
        console.error("Forced shutdown due to timeout");
        process.exit(1);
      }, 10000).unref();
    } else {
      await closePool();
      process.exit(0);
    }
  } catch (error) {
    console.error("Shutdown error:", error);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", async (reason) => {
  console.error("Unhandled Rejection:", reason);
  await shutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});