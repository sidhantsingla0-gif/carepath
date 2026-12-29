import bcrypt from "bcryptjs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../src/app";
import { signAuthToken } from "../src/middleware/auth";
import { FollowUpModel } from "../src/models/FollowUp";
import { UserModel } from "../src/models/User";

describe("auth routes and requireAuth middleware", () => {
  it("registers a new staff user and rejects duplicate emails", async () => {
    const passwordHash = await bcrypt.hash("password123", 4);
    const existing = new UserModel({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      passwordHash,
      role: "staff",
    });

    const findOneSpy = vi
      .spyOn(UserModel, "findOne")
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing);
    vi.spyOn(UserModel, "create").mockResolvedValueOnce(existing as never);

    const createdRes = await request(app).post("/api/auth/register").send({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      password: "password123",
    });

    expect(createdRes.status).toBe(201);
    expect(createdRes.body.success).toBe(true);
    expect(createdRes.body.data.token).toBeTypeOf("string");
    expect(createdRes.body.data.user.passwordHash).toBeUndefined();
    expect(createdRes.body.data.user.email).toBe("sam@carepath.demo");

    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      password: "password123",
    });

    expect(dupRes.status).toBe(409);
    expect(findOneSpy).toHaveBeenCalledTimes(2);
  });

  it("logs in with valid credentials and rejects wrong passwords", async () => {
    const passwordHash = await bcrypt.hash("correct-password", 4);
    const userDoc = new UserModel({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      passwordHash,
      role: "staff",
    });

    vi.spyOn(UserModel, "findOne").mockResolvedValue(userDoc);

    const okRes = await request(app).post("/api/auth/login").send({
      email: "sam@carepath.demo",
      password: "correct-password",
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTypeOf("string");

    const badRes = await request(app).post("/api/auth/login").send({
      email: "sam@carepath.demo",
      password: "wrong-password",
    });
    expect(badRes.status).toBe(401);
  });

  it("creates or signs into the demo staff account via /api/auth/demo", async () => {
    const demoDoc = new UserModel({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      passwordHash: "hash",
      role: "staff",
    });

    vi.spyOn(UserModel, "findOne").mockResolvedValueOnce(null);
    vi.spyOn(UserModel, "create").mockResolvedValueOnce(demoDoc as never);

    const res = await request(app).post("/api/auth/demo");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("sam@carepath.demo");
  });

  it("protects staff endpoints while keeping patient GET /api/follow-ups/:id public", async () => {
    const unauthList = await request(app).get("/api/follow-ups");
    expect(unauthList.status).toBe(401);

    const unauthNotifs = await request(app).get("/api/notifications");
    expect(unauthNotifs.status).toBe(401);

    const unauthMe = await request(app).get("/api/auth/me");
    expect(unauthMe.status).toBe(401);

    const invalidTokenRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");
    expect(invalidTokenRes.status).toBe(401);

    const samplePlan = new FollowUpModel({
      patientName: "Avery Brooks",
      care: "Welcome check-in",
      dueDate: "2026-12-30",
      steps: [{ label: "Confirm contact info" }],
    });
    vi.spyOn(FollowUpModel, "findById").mockResolvedValueOnce(samplePlan);

    const publicPatientRes = await request(app).get(`/api/follow-ups/${samplePlan._id}`);
    expect(publicPatientRes.status).toBe(200);
    expect(publicPatientRes.body.data.patientName).toBe("Avery Brooks");

    const userDoc = new UserModel({
      name: "Sam Carter",
      email: "sam@carepath.demo",
      passwordHash: "hash",
      role: "staff",
    });
    vi.spyOn(UserModel, "findById").mockReturnValue({
      select: vi.fn().mockResolvedValueOnce(userDoc),
    } as never);

    const token = signAuthToken({
      userId: String(userDoc._id),
      name: userDoc.name,
      email: userDoc.email,
      role: "staff",
    });

    const authMeRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(authMeRes.status).toBe(200);
    expect(authMeRes.body.data.name).toBe("Sam Carter");
  });
});
