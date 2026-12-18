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

const patientNameSchema = z
  .string()
  .trim()
  .min(1, { message: "Enter a patient name (up to 100 characters)." })
  .max(100, { message: "Enter a patient name (up to 100 characters)." });

const careSchema = z
  .string()
  .trim()
  .min(1, { message: "Enter a follow-up title (up to 120 characters)." })
  .max(120, { message: "Enter a follow-up title (up to 120 characters)." });

const dueDateSchema = z.string().refine(isValidDateOnly, { message: "Choose a valid due date." });

const stepLabelSchema = z
  .string()
  .trim()
  .min(1, { message: "Add between 1 and 20 steps, each with a description." })
  .max(160, { message: "Step descriptions must be 160 characters or fewer." });

export const stepInputSchema = z.object({
  label: stepLabelSchema,
});

export const updateStepItemSchema = z.object({
  _id: objectIdSchema.optional(),
  label: stepLabelSchema,
  completed: z.boolean({ message: "Step completion must be true or false." }).optional(),
});

export const createFollowUpSchema = z.object({
  patientName: patientNameSchema,
  care: careSchema,
  dueDate: dueDateSchema,
  needsReview: z.boolean({ message: "Needs review must be true or false." }).optional().default(false),
  steps: z
    .array(stepInputSchema)
    .min(1, { message: "Add between 1 and 20 steps, each with a description." })
    .max(20, { message: "Add between 1 and 20 steps, each with a description." }),
});

export const updateFollowUpSchema = z
  .object({
    patientName: patientNameSchema.optional(),
    care: careSchema.optional(),
    dueDate: dueDateSchema.optional(),
    needsReview: z.boolean({ message: "Needs review must be true or false." }).optional(),
    steps: z
      .array(updateStepItemSchema)
      .min(1, { message: "Add between 1 and 20 steps, each with a description." })
      .max(20, { message: "Add between 1 and 20 steps, each with a description." })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const updateStepSchema = z.object({
  completed: z.boolean({ message: "Completed must be true or false." }),
});

export const followUpStatusFilterSchema = z.enum([
  "all",
  "active",
  "on-track",
  "in-progress",
  "needs-review",
  "completed",
  "due-today",
  "overdue",
]);

export type FollowUpStatusFilter = z.infer<typeof followUpStatusFilterSchema>;

const emptyStringToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const listFollowUpsQuerySchema = z.object({
  status: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().toLowerCase().pipe(followUpStatusFilterSchema).optional()
  ),
  search: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().max(120, { message: "Search query must be 120 characters or fewer." }).optional()
  ),
});

export function getValidationMessage(error: ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}
