import express from "express";
import cors from "cors";
import { env } from "./config/env";
import followUpsRouter from "./routes/followUps";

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

app.use("/api/follow-ups", followUpsRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.use((error: HttpError, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    res.status(400).json({ success: false, message: "Invalid JSON request body." });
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