import { z } from "zod";

export const registerFormValidation = z
  .object({
    emailOrPhone: z
      .string({ required_error: "Email or phone number is required" })
      .trim()
      .refine(
        (value) => {
          const isEmail = z.string().email().safeParse(value).success;
          const isPhone = /^(\+?\d{1,4}[\s-]?)?\d{10}$/.test(value);
          return isEmail || isPhone;
        },
        {
          message: "Must be a valid email or phone number",
        }
      ),
    password: z
      .string({ required_error: "Password is required" })
      .min(6, "Password must be at least 6 characters"),
    confirmPassword: z
      .string({ required_error: "Confirm password is required" })
      .min(6, "Password must be at least 6 characters"),
    institute_id: z
      .string({ required_error: "Institute id is required" })
      .uuid({
        message: "Invalid institute id",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
