/**
 * db.js — MySQL database singleton using mysql2/promise.
 * Connects to MySQL using environment variables.
 */
const mysql = require("mysql2/promise");

let _pool = null;

/** Load or create the MySQL pool. */
function getPool() {
  if (_pool) return _pool;

  _pool = mysql.createPool({
    host:             process.env.DB_HOST || "localhost",
    user:             process.env.DB_USER || "root",
    password:         process.env.DB_PASSWORD || "",
    database:         process.env.DB_NAME || "roomiematch",
    port:             Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit:  10,
    queueLimit:       0,
    // Automatically convert MySQL decimal/double/int to JS types
    decimalNumbers:   true
  });

  return _pool;
}

/** Execute a write statement (INSERT / UPDATE / DELETE / CREATE). */
async function run(sql, params = []) {
  const pool = getPool();
  const [result] = await pool.execute(sql, params);
  return result;
}

/** Fetch a single row. */
async function get(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/** Fetch all matching rows. */
async function all(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/** Dummy function to prevent breakages of saveDb calls. */
function saveDb() {
  // No-op for MySQL
}

module.exports = { run, get, all, saveDb, getPool };
