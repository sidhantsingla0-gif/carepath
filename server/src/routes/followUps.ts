import { Router } from "express";
import { FollowUpModel } from "../models/FollowUp";
import {
  createFollowUpSchema,
  getValidationMessage,
  objectIdSchema,
  updateStepSchema,
} from "../validation/followUpSchemas";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const followUps = await FollowUpModel.find().sort({ createdAt: -1 });
    res.json({ success: true, data: followUps });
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

  try {
    const followUp = await FollowUpModel.findById(id);
    if (!followUp) {
      res.status(404).json({ success: false, message: "Follow-up not found." });
      return;
    }

    const step = followUp.steps.id(stepId);
    if (!step) {
      res.status(404).json({ success: false, message: "Checklist step not found." });
      return;
    }

    step.completed = completed;
    const isComplete = followUp.steps.every((item) => item.completed);
    followUp.completedAt = isComplete ? new Date() : null;
    await followUp.save();

    res.json({ success: true, data: followUp });
  } catch (error) {
    next(error);
  }
});

export default router;
