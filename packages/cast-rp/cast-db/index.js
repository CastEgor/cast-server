// packages/cast-rp/cast-db/index.js

const mysql = require('mysql2/promise'); // [web:896]

const DB_CONFIG = {
  host: '127.0.0.1',
  user: 'root',
  password: '15201520',
  database: 'cast_rp',
  charset: 'utf8mb4',
};

const pool = mysql.createPool({
  ...DB_CONFIG,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

console.log('[CAST-DB] MySQL pool ready');

const castDB = {
  pool,

  // mysql2/promise returns [rows, fields] for execute/query [web:896][web:888]
  async query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },

  async one(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows && rows[0] ? rows[0] : null;
  },

  // удобное имя для других модулей
  async queryAsync(sql, params = []) {
    return this.query(sql, params);
  },
};

global.castDB = castDB;
module.exports = castDB;
