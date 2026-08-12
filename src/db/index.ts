import { drizzle } from 'drizzle-orm/node-postgres';
import pkg from 'pg';
import * as schema from './schema.js';

const { Pool } = pkg;

if (typeof window !== 'undefined') {
  throw new Error("This file should not be imported on the client-side.");
}

const url = process.env.DATABASE_URL || `postgresql://${process.env.SQL_USER}:${process.env.SQL_PASSWORD}@${process.env.SQL_HOST}:5432/${process.env.SQL_DB_NAME}`;

const pool = new Pool({
  connectionString: url,
});

export const dbSql = drizzle(pool, { schema });
