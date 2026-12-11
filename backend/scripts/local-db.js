// A small PostgreSQL server for local development, with no Docker or install needed
// (PGlite: real Postgres compiled to WebAssembly). Data is kept in backend/.local-db/.
// It only listens on this computer.
//
//   npm run db:local
//
// backend/.env for this database:
//   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54329/postgres
//   DATABASE_POOL_MAX=1
// (PGlite is a single session, so the backend must use one connection.)
//
// For production use Supabase (see docs/deployment.md), never this.
const path = require('path');

const PORT = Number(process.env.LOCAL_DB_PORT) || 54329;
const DATA_DIR = path.join(__dirname, '..', '.local-db');

async function main() {
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  const db = await PGlite.create(DATA_DIR);
  const server = new PGLiteSocketServer({ db, port: PORT, host: '127.0.0.1', maxConnections: 1 });
  await server.start();
  console.log(`Local database running on 127.0.0.1:${PORT} (data in backend/.local-db). Press Ctrl+C to stop.`);

  const stop = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error('Could not start the local database:', err.message);
  process.exit(1);
});
