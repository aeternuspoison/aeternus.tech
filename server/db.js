const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL (connection string do Postgres).');
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });

let ready = null;
function init() {
  if (!ready) {
    ready = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS posts (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          excerpt TEXT NOT NULL DEFAULT '',
          content TEXT NOT NULL,
          published BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_posts_pub ON posts(published, created_at DESC);
      `);
      const { ADMIN_USER, ADMIN_PASSWORD } = process.env;
      if (ADMIN_USER && ADMIN_PASSWORD) {
        const hash = bcrypt.hashSync(ADMIN_PASSWORD, 12);
        await pool.query(
          `INSERT INTO users (username, password_hash) VALUES ($1, $2)
           ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
          [ADMIN_USER, hash]
        );
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

async function query(text, params) {
  await init();
  return pool.query(text, params);
}

module.exports = { query };
