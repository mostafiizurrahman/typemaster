import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url().or(z.string().startsWith("postgresql://")),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
  GUEST_COOKIE_NAME: z.string().min(1).default("typemaster_guest"),
  GUEST_CREDENTIAL_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(90),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid backend environment:", z.treeifyError(parsed.error));
  process.exit(1);
}

if (parsed.data.COOKIE_SAME_SITE === "none" && parsed.data.NODE_ENV !== "production") {
  console.warn("COOKIE_SAME_SITE=none requires HTTPS in browsers; use it only behind HTTPS.");
}

export const env = parsed.data;
