import { drizzle } from 'drizzle-orm/node-postgres';
import pkg from 'pg';
import * as schema from './schema.js';

const { Pool } = pkg;

if (typeof window !== 'undefined') {
  throw new Error("This file should not be imported on the client-side.");
}

const url = process.env.DATABASE_URL || (process.env.SQL_HOST ? `postgresql://${process.env.SQL_USER}:${process.env.SQL_PASSWORD}@${process.env.SQL_HOST}:5432/${process.env.SQL_DB_NAME}` : 'postgresql://localhost:5432/pneumoscan');

let dbSql: any;

try {
  const pool = new Pool({
    connectionString: url,
    connectionTimeoutMillis: 3000,
  });
  dbSql = drizzle(pool, { schema });
} catch {
  console.warn('[AI Studio] Database not connected — using mock');
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: any) => d?.data ?? {},
    update: async (d: any) => d?.data ?? {},
    delete: async () => ({}),
  };
  dbSql = new Proxy({}, {
    get: (_, prop) => prop === 'query'
      ? new Proxy({}, { get: () => noOp }) : async () => [],
  });
}

export { dbSql };
