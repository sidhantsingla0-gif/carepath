import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthenticatedUser {
  userId: string;
  name: string;
  email: string;
  role: "staff";
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export function signAuthToken(user: AuthenticatedUser): string {
  return jwt.sign(user, env.JWT_SECRET, { expiresIn: "7d" });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Authentication required." });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ success: false, message: "Authentication required." });
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as Partial<AuthenticatedUser>;
    if (!payload.userId || !payload.email || !payload.name) {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }

    (req as AuthenticatedRequest).user = {
      userId: payload.userId,
      name: payload.name,
      email: payload.email,
      role: payload.role === "staff" ? "staff" : "staff",
    };
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Session expired or invalid. Please sign in again.",
    });
  }
}
