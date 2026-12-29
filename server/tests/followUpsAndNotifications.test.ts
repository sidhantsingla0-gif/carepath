import { Readable } from "node:stream";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../src/app";
import { signAuthToken } from "../src/middleware/auth";
import { FollowUpModel } from "../src/models/FollowUp";
import { NotificationModel } from "../src/models/Notification";
import { defaultStorageService } from "../src/services/storage";

function makeStaffToken() {
  return signAuthToken({
    userId: "507f1f77bcf86cd799439011",
    name: "Sam Carter",
    email: "sam@carepath.demo",
    role: "staff",
  });
}

describe("health, error handling, and follow-up CRUD", () => {
  it("handles health check, 404 JSON fallback, and malformed JSON 400", async () => {
    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const notFound = await request(app).get("/api/unknown-route");
    expect(notFound.status).toBe(404);
    expect(notFound.body).toEqual({ success: false, message: "Route not found." });

    const badJson = await request(app)
      .post("/api/follow-ups")
      .set("Authorization", `Bearer ${makeStaffToken()}`)
      .set("Content-Type", "application/json")
      .send("{");
    expect(badJson.status).toBe(400);
    expect(badJson.body.message).toBe("Invalid JSON request body.");
  });

  it("validates query filters on GET /api/follow-ups", async () => {
    const token = makeStaffToken();
    const sortMock = vi.fn().mockResolvedValueOnce([]);
    const findSpy = vi.spyOn(FollowUpModel, "find").mockReturnValueOnce({
      sort: sortMock,
    } as never);

    const okRes = await request(app)
      .get("/api/follow-ups?status=needs-review&search=Avery")
      .set("Authorization", `Bearer ${token}`);
    expect(okRes.status).toBe(200);
    expect(findSpy).toHaveBeenCalledTimes(1);

    const badRes = await request(app)
      .get("/api/follow-ups?status=invalid-filter")
      .set("Authorization", `Bearer ${token}`);
    expect(badRes.status).toBe(400);
  });

  it("creates a follow-up and records a needs_review notification when flagged", async () => {
    const token = makeStaffToken();
    const createdDoc = new FollowUpModel({
      patientName: "Maya Lin",
      care: "Same-day scheduling follow-up",
      dueDate: "2026-12-30",
      needsReview: true,
      steps: [{ label: "Verify address", completed: false }],
    });

    vi.spyOn(FollowUpModel, "create").mockResolvedValueOnce(createdDoc as never);
    const notifSpy = vi.spyOn(NotificationModel, "create").mockResolvedValueOnce({} as never);

    const res = await request(app)
      .post("/api/follow-ups")
      .set("Authorization", `Bearer ${token}`)
      .send({
        patientName: "Maya Lin",
        care: "Same-day scheduling follow-up",
        dueDate: "2026-12-30",
        needsReview: true,
        steps: [{ label: "Verify address" }],
      });

    expect(res.status).toBe(201);
    expect(notifSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        patientName: "Maya Lin",
        type: "needs_review",
      })
    );
  });

  it("toggles checklist steps, sets completedAt, and emits completion notifications", async () => {
    const doc = new FollowUpModel({
      patientName: "Jordan Patel",
      care: "Wellness visit prep",
      dueDate: "2026-12-30",
      steps: [
        { label: "Step 1", completed: true },
        { label: "Step 2", completed: true },
      ],
      completedAt: new Date("2026-12-29T10:00:00Z"),
    });
    const stepId = String(doc.steps[1]._id);

    vi.spyOn(FollowUpModel, "findOneAndUpdate").mockResolvedValueOnce(doc as never);
    const notifSpy = vi.spyOn(NotificationModel, "create").mockResolvedValueOnce({} as never);

    const res = await request(app)
      .patch(`/api/follow-ups/${doc._id}/steps/${stepId}`)
      .send({ completed: true });

    expect(res.status).toBe(200);
    expect(res.body.data.completedAt).toBeTruthy();
    expect(notifSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "plan_completed",
        patientName: "Jordan Patel",
      })
    );
  });

  it("updates a follow-up plan and records needs_review when newly flagged", async () => {
    const token = makeStaffToken();
    const doc = new FollowUpModel({
      patientName: "Avery Brooks",
      care: "Welcome checklist",
      dueDate: "2026-12-30",
      needsReview: false,
      steps: [{ label: "Confirm contact info", completed: true }],
      completedAt: new Date(),
    });
    const existingStepId = String(doc.steps[0]._id);

    vi.spyOn(FollowUpModel, "findById").mockResolvedValueOnce(doc);
    vi.spyOn(doc, "save").mockResolvedValueOnce(doc);
    const notifSpy = vi.spyOn(NotificationModel, "create").mockResolvedValueOnce({} as never);

    const res = await request(app)
      .patch(`/api/follow-ups/${doc._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        needsReview: true,
        steps: [
          { _id: existingStepId, label: "Confirm contact info" },
          { label: "Bring photo ID" },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.needsReview).toBe(true);
    expect(res.body.data.steps).toHaveLength(2);
    expect(res.body.data.steps[0].completed).toBe(true);
    expect(res.body.data.completedAt).toBeNull();
    expect(notifSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "needs_review" })
    );
  });

  it("cascades storage and notification cleanup on DELETE /api/follow-ups/:id", async () => {
    const token = makeStaffToken();
    const doc = new FollowUpModel({
      patientName: "Sofia Reyes",
      care: "Post-visit follow-up",
      dueDate: "2026-12-28",
      steps: [{ label: "Download handout", completed: true }],
      attachments: [
        {
          fileId: "507f1f77bcf86cd799439022",
          fileName: "handout.pdf",
          contentType: "application/pdf",
          size: 100,
        },
      ],
    });

    vi.spyOn(FollowUpModel, "findByIdAndDelete").mockResolvedValueOnce(doc as never);
    const storageDeleteSpy = vi
      .spyOn(defaultStorageService, "delete")
      .mockResolvedValueOnce(undefined);
    const notifDeleteSpy = vi
      .spyOn(NotificationModel, "deleteMany")
      .mockResolvedValueOnce({ deletedCount: 2 } as never);

    const res = await request(app)
      .delete(`/api/follow-ups/${doc._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(storageDeleteSpy).toHaveBeenCalledWith("507f1f77bcf86cd799439022");
    expect(notifDeleteSpy).toHaveBeenCalledWith({ followUpId: doc._id });
  });
});

describe("attachment upload/download validation and notifications API", () => {
  it("validates upload types/sizes, stores valid PDFs, and handles missing files", async () => {
    const token = makeStaffToken();
    const doc = new FollowUpModel({
      patientName: "Noah Kim",
      care: "Check-in prep",
      dueDate: "2026-12-30",
      steps: [{ label: "Confirm slot" }],
    });

    const badTypeRes = await request(app)
      .post(`/api/follow-ups/${doc._id}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("hello"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });
    expect(badTypeRes.status).toBe(400);

    const spoofedRes = await request(app)
      .post(`/api/follow-ups/${doc._id}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("not a real pdf"), {
        filename: "fake.pdf",
        contentType: "application/pdf",
      });
    expect(spoofedRes.status).toBe(400);

    const oversizedRes = await request(app)
      .post(`/api/follow-ups/${doc._id}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.alloc(5 * 1024 * 1024 + 16), {
        filename: "huge.pdf",
        contentType: "application/pdf",
      });
    expect(oversizedRes.status).toBe(413);

    vi.spyOn(FollowUpModel, "findById").mockResolvedValue(doc);
    vi.spyOn(doc, "save").mockResolvedValue(doc);
    vi.spyOn(defaultStorageService, "upload").mockResolvedValueOnce({
      fileId: "507f1f77bcf86cd799439033",
      fileName: "guide.pdf",
      contentType: "application/pdf",
      size: 8,
    });
    const notifSpy = vi.spyOn(NotificationModel, "create").mockResolvedValueOnce({} as never);

    const uploadRes = await request(app)
      .post(`/api/follow-ups/${doc._id}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("%PDF-1.4"), {
        filename: "guide.pdf",
        contentType: "application/pdf",
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.attachments).toHaveLength(1);
    expect(notifSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "attachment_uploaded" })
    );

    const attId = uploadRes.body.data.attachments[0]._id;
    vi.spyOn(defaultStorageService, "downloadStream").mockReturnValueOnce(
      new Readable({
        read() {
          this.destroy(new Error("File not found"));
        },
      })
    );

    const missingStreamRes = await request(app).get(
      `/api/follow-ups/${doc._id}/attachments/${attId}`
    );
    expect(missingStreamRes.status).toBe(404);
    expect(missingStreamRes.headers["content-disposition"]).toBeUndefined();
  });

  it("lists notifications and marks individual or all notifications read", async () => {
    const token = makeStaffToken();
    const notif = new NotificationModel({
      followUpId: "507f1f77bcf86cd799439011",
      patientName: "Maya Lin",
      type: "needs_review",
      message: "Maya Lin's plan needs review.",
      read: false,
    });

    vi.spyOn(NotificationModel, "find").mockReturnValueOnce({
      sort: () => ({ limit: vi.fn().mockResolvedValueOnce([notif]) }),
    } as never);
    vi.spyOn(NotificationModel, "countDocuments").mockResolvedValueOnce(1 as never);

    const listRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.unreadCount).toBe(1);
    expect(listRes.body.data.items).toHaveLength(1);

    const badIdRes = await request(app)
      .patch("/api/notifications/bad-id/read")
      .set("Authorization", `Bearer ${token}`);
    expect(badIdRes.status).toBe(400);

    notif.read = true;
    vi.spyOn(NotificationModel, "findByIdAndUpdate").mockResolvedValueOnce(notif);
    const readRes = await request(app)
      .patch(`/api/notifications/${notif._id}/read`)
      .set("Authorization", `Bearer ${token}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.read).toBe(true);

    vi.spyOn(NotificationModel, "updateMany").mockResolvedValueOnce({
      modifiedCount: 1,
    } as never);
    const readAllRes = await request(app)
      .post("/api/notifications/read-all")
      .set("Authorization", `Bearer ${token}`);
    expect(readAllRes.status).toBe(200);
    expect(readAllRes.body.data.modifiedCount).toBe(1);
  });
});
