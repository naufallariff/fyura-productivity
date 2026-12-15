import "server-only";
import { z } from "zod";

const environment = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url(),
  DEFAULT_TIMEZONE: z.string().default("Asia/Jakarta"),
  AGENT_PAIRING_ENABLED: z
    .enum(["0", "1"])
    .default("0")
    .transform((value) => value === "1"),
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_GOOGLE_ID: z.string().min(1),
  AUTH_GOOGLE_SECRET: z.string().min(1),
  ALLOWED_EMAILS: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.email()).min(1)),
});

function loadEnvironment() {
  const result = environment.safeParse(process.env);
  if (!result.success) {
    // Only names are reported: parser errors must never expose secret input values.
    throw new Error(
      `Invalid environment keys: ${result.error.issues.map((issue) => issue.path.join(".")).join(", ")}`,
    );
  }
  return result.data;
}

export const env = loadEnvironment();
