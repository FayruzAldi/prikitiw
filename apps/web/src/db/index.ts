import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  __prikitiwPgClient?: ReturnType<typeof postgres>;
};

/**
 * Returns a Drizzle PostgreSQL client when DATABASE_URL is configured,
 * or null in zero-friction local/Vercel demo mode.
 */
export function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!globalForDb.__prikitiwPgClient) {
    globalForDb.__prikitiwPgClient = postgres(url, { prepare: false });
  }
  return drizzle(globalForDb.__prikitiwPgClient, { schema });
}
