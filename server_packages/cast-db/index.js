const mysql = require('mysql2/promise');

const DB_CONFIG = {
  host: '127.0.0.1',
  user: 'root',
  password: '15201520',
  database: 'cast_rp',
  charset: 'utf8mb4'
};

let pool;

async function init() {
  pool = mysql.createPool({
    ...DB_CONFIG,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  mp.print('[CAST-DB] MySQL pool ready');
}

init().catch((e) => mp.print(`[CAST-DB] init error: ${e.message}`));

global.castDB = {
  async query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },
  async one(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows && rows[0] ? rows[0] : null;
  }
};
