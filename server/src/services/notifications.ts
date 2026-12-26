import type { Types } from "mongoose";
import { NotificationModel, type NotificationType } from "../models/Notification";

export interface CreateNotificationInput {
  followUpId: string | Types.ObjectId;
  patientName: string;
  type: NotificationType;
  message: string;
}

export async function recordNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await NotificationModel.create({
      followUpId: input.followUpId,
      patientName: input.patientName,
      type: input.type,
      message: input.message.slice(0, 300),
    });
  } catch (error) {
    console.error("Failed to record in-app notification:", error);
  }
}
