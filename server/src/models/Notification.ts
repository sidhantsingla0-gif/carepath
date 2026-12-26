import { model, Schema } from "mongoose";

export const NOTIFICATION_TYPES = [
  "step_completed",
  "plan_completed",
  "needs_review",
  "attachment_uploaded",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema(
  {
    followUpId: {
      type: Schema.Types.ObjectId,
      ref: "FollowUp",
      required: true,
      index: true,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ read: 1, createdAt: -1 });

export const NotificationModel = model("Notification", notificationSchema);
