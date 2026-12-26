import "dotenv/config";
import { z } from "zod";

const DEV_FALLBACK_JWT_SECRET = "carepath-local-dev-jwt-secret-change-me";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    CLIENT_ORIGIN: z.string().trim().min(1).default("http://localhost:5173"),
    MONGODB_URI: z.string().trim().min(1).default("mongodb://127.0.0.1:27017/carepath"),
    JWT_SECRET: z.string().trim().optional(),
  })
  .transform((data) => ({
    ...data,
    JWT_SECRET: data.JWT_SECRET && data.JWT_SECRET.length > 0 ? data.JWT_SECRET : DEV_FALLBACK_JWT_SECRET,
  }))
  .refine(
    (data) => data.NODE_ENV !== "production" || data.JWT_SECRET !== DEV_FALLBACK_JWT_SECRET,
    {
      path: ["JWT_SECRET"],
      message: "JWT_SECRET must be set in production.",
    }
  )
  .refine((data) => data.JWT_SECRET.length >= 16, {
    path: ["JWT_SECRET"],
    message: "JWT_SECRET must be at least 16 characters.",
  });

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return result.data;
}

export const env = parseEnv();
