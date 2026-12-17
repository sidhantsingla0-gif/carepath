import { isValidObjectId } from "mongoose";
import { z, type ZodError } from "zod";

export function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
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

export const objectIdSchema = z
  .string()
  .refine((value) => isValidObjectId(value), { message: "Invalid follow-up or step id." });

export const stepInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, { message: "Add between 1 and 20 steps, each with a description." })
    .max(160, { message: "Step descriptions must be 160 characters or fewer." }),
});

export const createFollowUpSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, { message: "Enter a patient name (up to 100 characters)." })
    .max(100, { message: "Enter a patient name (up to 100 characters)." }),
  care: z
    .string()
    .trim()
    .min(1, { message: "Enter a follow-up title (up to 120 characters)." })
    .max(120, { message: "Enter a follow-up title (up to 120 characters)." }),
  dueDate: z.string().refine(isValidDateOnly, { message: "Choose a valid due date." }),
  needsReview: z.boolean().optional().default(false),
  steps: z
    .array(stepInputSchema)
    .min(1, { message: "Add between 1 and 20 steps, each with a description." })
    .max(20, { message: "Add between 1 and 20 steps, each with a description." }),
});

export const updateStepSchema = z.object({
  completed: z.boolean({ message: "Completed must be true or false." }),
});

export function getValidationMessage(error: ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}
