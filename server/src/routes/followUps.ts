import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { FollowUpModel } from "../models/FollowUp";

const router = Router();

function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidSteps(value: unknown): value is { label: string }[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 20 &&
    value.every(
      (step) =>
        typeof step?.label === "string" &&
        step.label.trim().length > 0 &&
        step.label.trim().length <= 160
    )
  );
}

router.get("/", async (_req, res, next) => {
  try {
    const followUps = await FollowUpModel.find().sort({ createdAt: -1 });
    res.json({ success: true, data: followUps });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const { patientName, care, dueDate, needsReview, steps } = req.body ?? {};

  if (
    typeof patientName !== "string" ||
    patientName.trim().length === 0 ||
    patientName.trim().length > 100
  ) {
    res.status(400).json({ success: false, message: "Enter a patient name (up to 100 characters)." });
    return;
  }

  if (
    typeof care !== "string" ||
    care.trim().length === 0 ||
    care.trim().length > 120
  ) {
    res.status(400).json({ success: false, message: "Enter a follow-up title (up to 120 characters)." });
    return;
  }

  if (!isValidDateOnly(dueDate)) {
    res.status(400).json({ success: false, message: "Choose a valid due date." });
    return;
  }

  if (!isValidSteps(steps)) {
    res.status(400).json({ success: false, message: "Add between 1 and 20 steps, each with a description." });
    return;
  }

  if (needsReview !== undefined && typeof needsReview !== "boolean") {
    res.status(400).json({ success: false, message: "Needs review must be true or false." });
    return;
  }

  try {
    const followUp = await FollowUpModel.create({
      patientName: patientName.trim(),
      care: care.trim(),
      dueDate,
      needsReview: needsReview ?? false,
      steps: steps.map(({ label }) => ({ label: label.trim(), completed: false })),
    });

    res.status(201).json({ success: true, data: followUp });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/steps/:stepId", async (req, res, next) => {
  const { id, stepId } = req.params;
  const { completed } = req.body ?? {};

  if (!isValidObjectId(id) || !isValidObjectId(stepId)) {
    res.status(400).json({ success: false, message: "Invalid follow-up or step id." });
    return;
  }

  if (typeof completed !== "boolean") {
    res.status(400).json({ success: false, message: "Completed must be true or false." });
    return;
  }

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
