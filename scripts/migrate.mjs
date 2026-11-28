import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

if (!process.env.DATABASE_URL_MIGRATE) {
  console.error("DATABASE_URL_MIGRATE is required");
  process.exit(1);
}
const client = postgres(process.env.DATABASE_URL_MIGRATE, {
  max: 1,
  prepare: false,
  connect_timeout: 10,
  onnotice: () => {},
});
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.info("Drizzle migrations applied successfully");
} catch (error) {
  // Driver errors can contain a query and its parameter values. Never dump them.
  const cause = error?.cause ?? error;
  console.error("Migration failed", { code: cause?.code ?? "UNKNOWN" });
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 2 });
}
