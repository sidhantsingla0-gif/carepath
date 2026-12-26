import express from "express";
import cors from "cors";
import multer from "multer";
import { env } from "./config/env";
import { requireAuth } from "./middleware/auth";
import { UploadValidationError } from "./middleware/upload";
import authRouter from "./routes/auth";
import followUpsRouter from "./routes/followUps";
import notificationsRouter from "./routes/notifications";

type HttpError = Error & {
  status?: number;
  type?: string;
};

const app = express();
const allowedOrigins = env.CLIENT_ORIGIN
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Carepath API is running",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/follow-ups", followUpsRouter);
app.use("/api/notifications", requireAuth, notificationsRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.use((error: HttpError, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    res.status(400).json({ success: false, message: "Invalid JSON request body." });
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ success: false, message: "File is too large. Maximum size is 5 MB." });
      return;
    }
    if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE") {
      res.status(400).json({
        success: false,
        message: "Upload a single PDF, PNG, or JPEG file under the 'file' field.",
      });
      return;
    }
    res.status(400).json({ success: false, message: error.message });
    return;
  }

  if (error instanceof UploadValidationError) {
    res.status(400).json({ success: false, message: error.message });
    return;
  }

  if (error.type === "entity.too.large" || error.status === 413) {
    res.status(413).json({ success: false, message: "Request body is too large." });
    return;
  }

  console.error(error);
  res.status(500).json({ success: false, message: "The server could not complete the request." });
});

export default app;
