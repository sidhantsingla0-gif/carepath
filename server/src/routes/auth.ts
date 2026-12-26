import bcrypt from "bcryptjs";
import { Router } from "express";
import { requireAuth, signAuthToken, type AuthenticatedRequest } from "../middleware/auth";
import { UserModel } from "../models/User";
import { loginSchema, registerSchema } from "../validation/authSchemas";
import { getValidationMessage } from "../validation/followUpSchemas";

export const DEMO_STAFF_EMAIL = "sam@carepath.demo";
export const DEMO_STAFF_NAME = "Sam Carter";
export const DEMO_STAFF_PASSWORD = "carepath-demo-password";

function toPublicUser(user: { _id: unknown; name: string; email: string; role: string }) {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role === "staff" ? ("staff" as const) : ("staff" as const),
  };
}

const router = Router();

router.post("/register", async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: getValidationMessage(parsed.error, "Invalid registration details."),
    });
    return;
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await UserModel.findOne({ email });
    if (existing) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await UserModel.create({
      name,
      email,
      passwordHash,
      role: "staff",
    });

    const user = toPublicUser(created);
    const token = signAuthToken({
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({ success: true, data: { token, user } });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: getValidationMessage(parsed.error, "Invalid login credentials."),
    });
    return;
  }

  const { email, password } = parsed.data;

  try {
    const userDoc = await UserModel.findOne({ email });
    if (!userDoc) {
      res.status(401).json({ success: false, message: "Invalid email or password." });
      return;
    }

    const isMatch = await bcrypt.compare(password, userDoc.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: "Invalid email or password." });
      return;
    }

    const user = toPublicUser(userDoc);
    const token = signAuthToken({
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.json({ success: true, data: { token, user } });
  } catch (error) {
    next(error);
  }
});

router.post("/demo", async (_req, res, next) => {
  try {
    let demoUser = await UserModel.findOne({ email: DEMO_STAFF_EMAIL });
    if (!demoUser) {
      const passwordHash = await bcrypt.hash(DEMO_STAFF_PASSWORD, 10);
      demoUser = await UserModel.create({
        name: DEMO_STAFF_NAME,
        email: DEMO_STAFF_EMAIL,
        passwordHash,
        role: "staff",
      });
    }

    const user = toPublicUser(demoUser);
    const token = signAuthToken({
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.json({ success: true, data: { token, user } });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userDoc = await UserModel.findById(req.user!.userId).select("-passwordHash");
    if (!userDoc) {
      res.status(401).json({
        success: false,
        message: "Account no longer exists. Please sign in again.",
      });
      return;
    }

    res.json({ success: true, data: toPublicUser(userDoc) });
  } catch (error) {
    next(error);
  }
});

export default router;
