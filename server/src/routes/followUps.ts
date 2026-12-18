import { Router } from "express";
import { Types } from "mongoose";
import { FollowUpModel } from "../models/FollowUp";
import {
  createFollowUpSchema,
  getValidationMessage,
  listFollowUpsQuerySchema,
  objectIdSchema,
  updateFollowUpSchema,
  updateStepSchema,
  type FollowUpStatusFilter,
} from "../validation/followUpSchemas";

const router = Router();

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

router.get("/", async (req, res, next) => {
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

router.get("/:id", async (req, res, next) => {
  const { id } = req.params;
  if (!objectIdSchema.safeParse(id).success) {
    res.status(400).json({ success: false, message: "Invalid follow-up id." });
    return;
  }

  try {
    const followUp = await FollowUpModel.findById(id);
    if (!followUp) {
      res.status(404).json({ success: false, message: "Follow-up not found." });
      return;
    }

    res.json({ success: true, data: followUp });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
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

    res.status(201).json({ success: true, data: followUp });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  const { id } = req.params;
  if (!objectIdSchema.safeParse(id).success) {
    res.status(400).json({ success: false, message: "Invalid follow-up id." });
    return;
  }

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
    const followUp = await FollowUpModel.findById(id);
    if (!followUp) {
      res.status(404).json({ success: false, message: "Follow-up not found." });
      return;
    }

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

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  const { id } = req.params;
  if (!objectIdSchema.safeParse(id).success) {
    res.status(400).json({ success: false, message: "Invalid follow-up id." });
    return;
  }

  try {
    const deleted = await FollowUpModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: "Follow-up not found." });
      return;
    }

    res.json({ success: true, data: { _id: id } });
  } catch (error) {
    next(error);
  }
});

export default router;
