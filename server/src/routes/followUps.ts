import { Router, type NextFunction, type Request, type Response } from "express";
import { Types } from "mongoose";
import { requireAuth } from "../middleware/auth";
import {
  attachmentUpload,
  matchesAllowedSignature,
  MAX_ATTACHMENTS_PER_PLAN,
  sanitizeFileName,
} from "../middleware/upload";
import { FollowUpModel } from "../models/FollowUp";
import { NotificationModel } from "../models/Notification";
import { recordNotification } from "../services/notifications";
import { defaultStorageService, type StorageService } from "../services/storage";
import {
  createFollowUpSchema,
  getValidationMessage,
  listFollowUpsQuerySchema,
  objectIdSchema,
  updateFollowUpSchema,
  updateStepSchema,
  type FollowUpStatusFilter,
} from "../validation/followUpSchemas";

function getTodayDateOnly(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFollowUpFilter(
  status: FollowUpStatusFilter | undefined,
  search: string | undefined,
  today: string
): Record<string, unknown> {
  const conditions: Record<string, unknown>[] = [];

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    conditions.push({ $or: [{ patientName: regex }, { care: regex }] });
  }

  switch (status) {
    case "active":
      conditions.push({ "steps.completed": false });
      break;
    case "completed":
      conditions.push({ steps: { $not: { $elemMatch: { completed: false } } } });
      break;
    case "needs-review":
      conditions.push({ "steps.completed": false, needsReview: true });
      break;
    case "in-progress":
      conditions.push({ "steps.completed": false });
      conditions.push({ "steps.completed": true });
      conditions.push({ needsReview: false });
      break;
    case "on-track":
      conditions.push({
        needsReview: false,
        steps: { $not: { $elemMatch: { completed: true } } },
      });
      break;
    case "due-today":
      conditions.push({ "steps.completed": false, dueDate: today });
      break;
    case "overdue":
      conditions.push({ "steps.completed": false, dueDate: { $lt: today } });
      break;
    case "all":
    case undefined:
      break;
  }

  if (conditions.length === 0) {
    return {};
  }
  if (conditions.length === 1) {
    return conditions[0];
  }
  return { $and: conditions };
}

function validateIdParam(req: Request, res: Response, next: NextFunction) {
  const id = req.params.id;
  if (!objectIdSchema.safeParse(id).success) {
    res.status(400).json({ success: false, message: "Invalid follow-up id." });
    return;
  }
  next();
}

export function createFollowUpsRouter(storage: StorageService = defaultStorageService) {
  const router = Router();

  router.get("/", requireAuth, async (req, res, next) => {
    const parsedQuery = listFollowUpsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      res.status(400).json({
        success: false,
        message: getValidationMessage(parsedQuery.error, "Invalid query parameters."),
      });
      return;
    }

    const { status, search } = parsedQuery.data;
    const filter = buildFollowUpFilter(status, search, getTodayDateOnly());

    try {
      const followUps = await FollowUpModel.find(filter).sort({ createdAt: -1 });
      res.json({ success: true, data: followUps });
    } catch (error) {
      next(error);
    }
  });

  router.get("/:id", validateIdParam, async (req, res, next) => {
    try {
      const followUp = await FollowUpModel.findById(req.params.id);
      if (!followUp) {
        res.status(404).json({ success: false, message: "Follow-up not found." });
        return;
      }

      res.json({ success: true, data: followUp });
    } catch (error) {
      next(error);
    }
  });

  router.post("/", requireAuth, async (req, res, next) => {
    const parsed = createFollowUpSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: getValidationMessage(parsed.error, "Invalid follow-up details."),
      });
      return;
    }

    const { patientName, care, dueDate, needsReview, steps } = parsed.data;

    try {
      const followUp = await FollowUpModel.create({
        patientName,
        care,
        dueDate,
        needsReview,
        steps: steps.map(({ label }) => ({ label, completed: false })),
      });

      if (followUp.needsReview) {
        await recordNotification({
          followUpId: followUp._id,
          patientName: followUp.patientName,
          type: "needs_review",
          message: `${followUp.patientName}'s plan "${followUp.care}" was flagged for staff review.`,
        });
      }

      res.status(201).json({ success: true, data: followUp });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/:id", requireAuth, validateIdParam, async (req, res, next) => {
    const parsedBody = updateFollowUpSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        success: false,
        message: getValidationMessage(parsedBody.error, "Invalid follow-up update."),
      });
      return;
    }

    const { patientName, care, dueDate, needsReview, steps } = parsedBody.data;

    try {
      const followUp = await FollowUpModel.findById(req.params.id);
      if (!followUp) {
        res.status(404).json({ success: false, message: "Follow-up not found." });
        return;
      }

      const wasNeedsReview = followUp.needsReview;
      if (patientName !== undefined) followUp.patientName = patientName;
      if (care !== undefined) followUp.care = care;
      if (dueDate !== undefined) followUp.dueDate = dueDate;
      if (needsReview !== undefined) followUp.needsReview = needsReview;

      if (steps !== undefined) {
        const existingSteps = new Map(
          followUp.steps.map((step) => [String(step._id), step])
        );

        const nextSteps = steps.map((step) => {
          const matched = step._id ? existingSteps.get(step._id) : undefined;
          return {
            _id: matched ? matched._id : new Types.ObjectId(),
            label: step.label,
            completed: step.completed ?? matched?.completed ?? false,
          };
        });

        followUp.set("steps", nextSteps);
      }

      const isComplete = followUp.steps.every((item) => item.completed);
      followUp.completedAt = isComplete ? (followUp.completedAt ?? new Date()) : null;
      await followUp.save();

      if (followUp.needsReview && !wasNeedsReview) {
        await recordNotification({
          followUpId: followUp._id,
          patientName: followUp.patientName,
          type: "needs_review",
          message: `${followUp.patientName}'s plan "${followUp.care}" was flagged for staff review.`,
        });
      }

      res.json({ success: true, data: followUp });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/:id/steps/:stepId", async (req, res, next) => {
    const { id, stepId } = req.params;
    if (!objectIdSchema.safeParse(id).success || !objectIdSchema.safeParse(stepId).success) {
      res.status(400).json({ success: false, message: "Invalid follow-up or step id." });
      return;
    }

    const parsedBody = updateStepSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        success: false,
        message: getValidationMessage(parsedBody.error, "Completed must be true or false."),
      });
      return;
    }

    const { completed } = parsedBody.data;
    const stepObjectId = new Types.ObjectId(stepId);

    try {
      const updated = await FollowUpModel.findOneAndUpdate(
        { _id: id, "steps._id": stepObjectId },
        [
          {
            $set: {
              steps: {
                $map: {
                  input: "$steps",
                  as: "step",
                  in: {
                    $cond: [
                      { $eq: ["$$step._id", stepObjectId] },
                      { $mergeObjects: ["$$step", { completed }] },
                      "$$step",
                    ],
                  },
                },
              },
            },
          },
          {
            $set: {
              completedAt: {
                $cond: [
                  {
                    $allElementsTrue: {
                      $map: { input: "$steps", as: "s", in: "$$s.completed" },
                    },
                  },
                  { $ifNull: ["$completedAt", "$$NOW"] },
                  null,
                ],
              },
              updatedAt: "$$NOW",
            },
          },
        ],
        { returnDocument: "after", updatePipeline: true }
      );

      if (!updated) {
        const exists = await FollowUpModel.exists({ _id: id });
        res.status(404).json({
          success: false,
          message: exists ? "Checklist step not found." : "Follow-up not found.",
        });
        return;
      }

      if (completed) {
        const completedCount = updated.steps.filter((item) => item.completed).length;
        const totalCount = updated.steps.length;
        const allComplete = completedCount === totalCount;
        const toggledStep = updated.steps.id(stepId);

        await recordNotification({
          followUpId: updated._id,
          patientName: updated.patientName,
          type: allComplete ? "plan_completed" : "step_completed",
          message: allComplete
            ? `${updated.patientName} completed all checklist steps for "${updated.care}".`
            : `${updated.patientName} completed "${toggledStep?.label ?? "a checklist step"}" (${completedCount}/${totalCount}).`,
        });
      }

      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/:id/attachments",
    requireAuth,
    validateIdParam,
    attachmentUpload.single("file"),
    async (req, res, next) => {
      const file = req.file;
      if (!file || file.size === 0) {
        res.status(400).json({
          success: false,
          message: "Select a non-empty PDF, PNG, or JPEG file to upload.",
        });
        return;
      }

      if (!matchesAllowedSignature(file.buffer, file.mimetype)) {
        res.status(400).json({
          success: false,
          message: "File content does not match a valid PDF, PNG, or JPEG document.",
        });
        return;
      }

      try {
        const followUp = await FollowUpModel.findById(req.params.id);
        if (!followUp) {
          res.status(404).json({ success: false, message: "Follow-up not found." });
          return;
        }

        if (followUp.attachments.length >= MAX_ATTACHMENTS_PER_PLAN) {
          res.status(400).json({
            success: false,
            message: `A follow-up plan can have at most ${MAX_ATTACHMENTS_PER_PLAN} attachments.`,
          });
          return;
        }

        const safeName = sanitizeFileName(file.originalname);
        const stored = await storage.upload({
          buffer: file.buffer,
          fileName: safeName,
          contentType: file.mimetype,
          metadata: { followUpId: String(followUp._id) },
        });

        try {
          followUp.attachments.push({
            fileId: stored.fileId,
            fileName: stored.fileName,
            contentType: stored.contentType,
            size: stored.size,
            uploadedAt: new Date(),
          });
          await followUp.save();
        } catch (saveError) {
          await storage.delete(stored.fileId).catch(() => undefined);
          throw saveError;
        }

        await recordNotification({
          followUpId: followUp._id,
          patientName: followUp.patientName,
          type: "attachment_uploaded",
          message: `Document "${stored.fileName}" was attached to ${followUp.patientName}'s plan.`,
        });

        res.status(201).json({ success: true, data: followUp });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get("/:id/attachments/:attachmentId", async (req, res, next) => {
    const { id, attachmentId } = req.params;
    if (!objectIdSchema.safeParse(id).success || !objectIdSchema.safeParse(attachmentId).success) {
      res.status(400).json({ success: false, message: "Invalid follow-up or attachment id." });
      return;
    }

    try {
      const followUp = await FollowUpModel.findById(id);
      if (!followUp) {
        res.status(404).json({ success: false, message: "Follow-up not found." });
        return;
      }

      const attachment = followUp.attachments.id(attachmentId);
      if (!attachment) {
        res.status(404).json({ success: false, message: "Attachment not found." });
        return;
      }

      const disposition = req.query.download === "1" ? "attachment" : "inline";
      const safeName = sanitizeFileName(attachment.fileName).replace(/"/g, "");
      const stream = storage.downloadStream(attachment.fileId);

      stream.on("error", (streamError) => {
        if (!res.headersSent) {
          res.removeHeader("Content-Disposition");
          res.removeHeader("Content-Type");
          res.removeHeader("X-Content-Type-Options");
          res.status(404).json({ success: false, message: "Stored file could not be found." });
          return;
        }
        next(streamError);
      });

      res.setHeader("Content-Type", attachment.contentType);
      res.setHeader("Content-Disposition", `${disposition}; filename="${safeName}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      stream.pipe(res);
    } catch (error) {
      next(error);
    }
  });

  router.delete("/:id/attachments/:attachmentId", requireAuth, async (req, res, next) => {
    const id = String(req.params.id);
    const attachmentId = String(req.params.attachmentId);
    if (!objectIdSchema.safeParse(id).success || !objectIdSchema.safeParse(attachmentId).success) {
      res.status(400).json({ success: false, message: "Invalid follow-up or attachment id." });
      return;
    }

    try {
      const followUp = await FollowUpModel.findById(id);
      if (!followUp) {
        res.status(404).json({ success: false, message: "Follow-up not found." });
        return;
      }

      const attachment = followUp.attachments.id(attachmentId);
      if (!attachment) {
        res.status(404).json({ success: false, message: "Attachment not found." });
        return;
      }

      const fileId = attachment.fileId;
      attachment.deleteOne();
      await followUp.save();
      await storage.delete(fileId).catch(() => undefined);

      res.json({ success: true, data: followUp });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/:id", requireAuth, validateIdParam, async (req, res, next) => {
    try {
      const deleted = await FollowUpModel.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: "Follow-up not found." });
        return;
      }

      const fileIds = deleted.attachments.map((attachment) => attachment.fileId);
      if (fileIds.length > 0) {
        await Promise.allSettled(fileIds.map((fileId) => storage.delete(fileId)));
      }
      await NotificationModel.deleteMany({ followUpId: deleted._id }).catch(() => undefined);

      res.json({ success: true, data: { _id: req.params.id } });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export default createFollowUpsRouter();
