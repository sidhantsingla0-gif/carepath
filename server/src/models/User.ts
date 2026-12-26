import { model, Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["staff"], default: "staff" },
  },
  { timestamps: true }
);

export const UserModel = model("User", userSchema);
