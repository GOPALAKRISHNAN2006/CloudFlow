import { z } from "zod";

const strongPasswordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters long.")
  .max(128, "Password must not exceed 128 characters.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[0-9]/, "Include at least one number.")
  .regex(
    /[^A-Za-z0-9]/,
    "Include at least one special character (e.g. !@#$%)."
  );

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Work email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    organizationName: z
      .string()
      .trim()
      .min(2, "Organization name must be at least 2 characters.")
      .max(120, "Organization name must not exceed 120 characters."),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must not exceed 120 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Work email is required.")
      .email("Enter a valid work email address."),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
    acceptTerms: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passwords do not match.",
        path: ["confirmPassword"],
      });
    }
    if (!data.acceptTerms) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "You must accept the Terms of Service and Privacy Policy.",
        path: ["acceptTerms"],
      });
    }
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const resendVerificationSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
});

export type ResendVerificationFormValues = z.infer<
  typeof resendVerificationSchema
>;

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function evaluatePasswordStrength(
  password: string
): PasswordStrengthResult {
  if (!password) return { score: 0, label: "Enter password" };

  let passed = 0;
  if (password.length >= 10) passed += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) passed += 1;
  if (/[0-9]/.test(password)) passed += 1;
  if (/[^A-Za-z0-9]/.test(password)) passed += 1;

  if (passed <= 1) return { score: 1, label: "Weak" };
  if (passed === 2) return { score: 2, label: "Fair" };
  if (passed === 3) return { score: 3, label: "Good" };
  return { score: 4, label: "Strong" };
}
