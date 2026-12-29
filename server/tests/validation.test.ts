import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/config/env";
import { matchesAllowedSignature, sanitizeFileName } from "../src/middleware/upload";
import { buildSeedFollowUps } from "../src/seed";
import { loginSchema, registerSchema } from "../src/validation/authSchemas";
import {
  createFollowUpSchema,
  isValidDateOnly,
  listFollowUpsQuerySchema,
  updateFollowUpSchema,
  updateStepSchema,
} from "../src/validation/followUpSchemas";

describe("env configuration validation", () => {
  it("uses development defaults when env vars are omitted", () => {
    const parsed = parseEnv({});
    expect(parsed.PORT).toBe(3000);
    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.JWT_SECRET.length).toBeGreaterThanOrEqual(16);
  });

  it("requires an explicit JWT_SECRET in production", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://127.0.0.1:27017/carepath",
      })
    ).toThrow(/JWT_SECRET/);
  });

  it("rejects short JWT_SECRET values", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "development",
        JWT_SECRET: "too-short",
      })
    ).toThrow(/at least 16 characters/);
  });
});

describe("follow-up Zod schemas", () => {
  it("validates calendar-accurate YYYY-MM-DD dates", () => {
    expect(isValidDateOnly("2026-12-29")).toBe(true);
    expect(isValidDateOnly("2024-02-29")).toBe(true);
    expect(isValidDateOnly("2026-02-30")).toBe(false);
    expect(isValidDateOnly("2026-13-01")).toBe(false);
    expect(isValidDateOnly("12-29-2026")).toBe(false);
  });

  it("trims valid createFollowUpSchema payloads and defaults needsReview", () => {
    const result = createFollowUpSchema.safeParse({
      patientName: "  Avery Brooks  ",
      care: "  Welcome check-in ",
      dueDate: "2026-12-30",
      steps: [{ label: "  Confirm contact info  " }],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.patientName).toBe("Avery Brooks");
      expect(result.data.care).toBe("Welcome check-in");
      expect(result.data.needsReview).toBe(false);
      expect(result.data.steps[0].label).toBe("Confirm contact info");
    }
  });

  it("rejects empty updates on updateFollowUpSchema", () => {
    const result = updateFollowUpSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Provide at least one field to update.");
    }
  });

  it("validates query filters and step completion booleans", () => {
    const queryOk = listFollowUpsQuerySchema.safeParse({
      status: "  NEEDS-REVIEW ",
      search: "  Avery ",
    });
    expect(queryOk.success).toBe(true);
    if (queryOk.success) {
      expect(queryOk.data.status).toBe("needs-review");
      expect(queryOk.data.search).toBe("Avery");
    }

    expect(listFollowUpsQuerySchema.safeParse({ status: "unknown" }).success).toBe(false);
    expect(updateStepSchema.safeParse({ completed: "yes" }).success).toBe(false);
  });
});

describe("auth Zod schemas", () => {
  it("normalizes email casing and checks password length on register", () => {
    const ok = registerSchema.safeParse({
      name: " Sam Carter ",
      email: "  SAM@Carepath.Demo ",
      password: "password123",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("sam@carepath.demo");
      expect(ok.data.name).toBe("Sam Carter");
    }

    expect(
      registerSchema.safeParse({
        name: "Sam",
        email: "sam@carepath.demo",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "password123",
      }).success
    ).toBe(false);
  });
});

describe("upload helpers and seed generator", () => {
  it("verifies magic bytes for PDF, PNG, and JPEG", () => {
    expect(matchesAllowedSignature(Buffer.from("%PDF-1.7"), "application/pdf")).toBe(true);
    expect(matchesAllowedSignature(Buffer.from("not a pdf"), "application/pdf")).toBe(false);
    expect(
      matchesAllowedSignature(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        "image/png"
      )
    ).toBe(true);
    expect(
      matchesAllowedSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg")
    ).toBe(true);
  });

  it("sanitizes unsafe path segments in file names", () => {
    expect(sanitizeFileName("../../care guide?.pdf")).toBe("care guide_.pdf");
  });

  it("builds valid fictional seed plans covering all statuses", () => {
    const plans = buildSeedFollowUps(new Date("2026-12-29T12:00:00"));
    expect(plans).toHaveLength(6);
    for (const plan of plans) {
      expect(createFollowUpSchema.safeParse(plan).success).toBe(true);
    }
    expect(plans.some((p) => p.completedAt !== null)).toBe(true);
    expect(plans.some((p) => p.needsReview)).toBe(true);
    expect(plans.some((p) => p.dueDate < "2026-12-29" && p.completedAt === null)).toBe(true);
  });
});
