const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Railway inyecta DATABASE_URL automáticamente al enlazar un Postgres.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn(
    '[db] No se encontró DATABASE_URL. Configura una base de datos PostgreSQL ' +
    '(en Railway: New -> Database -> PostgreSQL, se enlaza sola al backend).'
  );
}

const pool = new Pool({
  connectionString,
  ssl: connectionString && connectionString.includes('railway')
    ? { rejectUnauthorized: false }
    : false,
});

async function initSchema() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schema);
  console.log('[db] Esquema verificado/creado correctamente.');
}

module.exports = { pool, initSchema };
