const { Pool } = require("pg");
const env = require("../config/env");

const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolMax,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL idle client error:", error);
});

async function testConnection() {
  const client = await pool.connect();

  try {
    const result = await client.query("SELECT NOW() AS now");
    console.log("PostgreSQL connected:", result.rows[0].now);
  } finally {
    client.release();
  }
}

async function query(text, params = []) {
  return pool.query(text, params);
}

async function getClient() {
  return pool.connect();
}

async function closePool() {
  await pool.end();
  console.log("PostgreSQL pool closed");
}

module.exports = {
  pool,
  query,
  getClient,
  testConnection,
  closePool
};