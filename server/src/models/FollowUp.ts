import { model, Schema } from "mongoose";

const followUpStepSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 160 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const followUpSchema = new Schema(
  {
    patientName: { type: String, required: true, trim: true, maxlength: 100 },
    care: { type: String, required: true, trim: true, maxlength: 120 },
    dueDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    needsReview: { type: Boolean, default: false },
    steps: {
      type: [followUpStepSchema],
      validate: {
        validator: (steps: unknown[]) => steps.length > 0 && steps.length <= 20,
        message: "A follow-up must have between 1 and 20 steps.",
      },
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const FollowUpModel = model("FollowUp", followUpSchema);
