import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Enter your full name (up to 80 characters)." })
    .max(80, { message: "Enter your full name (up to 80 characters)." }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: "Enter a valid email address." })
    .max(160, { message: "Email address is too long." }),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters." })
    .max(100, { message: "Password must be 100 characters or fewer." }),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: "Enter a valid email address." }),
  password: z
    .string()
    .min(1, { message: "Enter your password." })
    .max(100, { message: "Password is too long." }),
});
