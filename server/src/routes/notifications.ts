import { Router } from "express";
import { z } from "zod";
import { NotificationModel } from "../models/Notification";
import { getValidationMessage, objectIdSchema } from "../validation/followUpSchemas";

const listNotificationsQuerySchema = z.object({
  unreadOnly: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

const router = Router();

router.get("/", async (req, res, next) => {
  const parsedQuery = listNotificationsQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    res.status(400).json({
      success: false,
      message: getValidationMessage(parsedQuery.error, "Invalid notification query parameters."),
    });
    return;
  }

  const { unreadOnly, limit } = parsedQuery.data;
  const filter = unreadOnly ? { read: false } : {};

  try {
    const [items, unreadCount] = await Promise.all([
      NotificationModel.find(filter).sort({ createdAt: -1 }).limit(limit),
      NotificationModel.countDocuments({ read: false }),
    ]);

    res.json({
      success: true,
      data: {
        items,
        unreadCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post("/read-all", async (_req, res, next) => {
  try {
    const result = await NotificationModel.updateMany(
      { read: false },
      { $set: { read: true } }
    );

    res.json({
      success: true,
      data: { modifiedCount: result.modifiedCount ?? 0 },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/read", async (req, res, next) => {
  const { id } = req.params;
  if (!objectIdSchema.safeParse(id).success) {
    res.status(400).json({ success: false, message: "Invalid notification id." });
    return;
  }

  try {
    const notification = await NotificationModel.findByIdAndUpdate(
      id,
      { $set: { read: true } },
      { returnDocument: "after" }
    );

    if (!notification) {
      res.status(404).json({ success: false, message: "Notification not found." });
      return;
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
});

export default router;
