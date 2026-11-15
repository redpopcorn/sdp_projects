import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const databaseUrl =
  process.env.DATABASE_URL ||
  'postgresql://advisor_user:advisor_password@localhost:5432/advisor_db';

const readOnlyDatabaseUrl =
  process.env.DATABASE_RO_URL || databaseUrl;

// Primary Read-Write Pool (used by REST API, Migrations, Seed)
export const rwPool = new Pool({
  connectionString: databaseUrl,
});

export const db = drizzle(rwPool, { schema });

// Read-Only Pool (used exclusively by Chat/RAG service, enforcing Non-Negotiable Rule 3)
export const roPool = new Pool({
  connectionString: readOnlyDatabaseUrl,
});

export const dbReadOnly = drizzle(roPool, { schema });
