import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, rwPool } from './index.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  console.log('[Migrate] Starting database schema migrations...');
  const migrationsFolder = path.resolve(__dirname, '../../drizzle');

  try {
    // Test connectivity
    const client = await rwPool.connect();
    client.release();

    await migrate(db, { migrationsFolder });
    console.log('[Migrate] ✓ Database migrations applied successfully.');
    return true;
  } catch (error) {
    console.error('[Migrate] ✗ Database migration error:', error);
    throw error;
  }
}

// Execute when invoked directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(async () => {
      await rwPool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Migrate] Migration failed:', err.message);
      await rwPool.end();
      process.exit(1);
    });
}
