import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/server/config/env";
import * as schema from "./schema";

// One connection pool per process. In development it is cached on globalThis
// so that hot reloads do not open a new pool on every change.
const globalForDb = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

export const sqlClient =
  globalForDb.sql ??
  postgres(env.DATABASE_URL, {
    max: env.NODE_ENV === "production" ? 10 : 8,
    idle_timeout: 20,
    connect_timeout: 10,
    // Required for the Supabase transaction pooler (port 6543).
    // Prepared statements are not supported across pooled transactions.
    prepare: false,
  });

if (env.NODE_ENV !== "production") globalForDb.sql = sqlClient;

export const db = drizzle(sqlClient, { schema });
