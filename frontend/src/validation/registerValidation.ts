import { z } from 'zod';
import { UserRole } from '@/types/types';

const registerFields = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  role: z.enum([UserRole.LANDLORD, UserRole.TENANT], {
    required_error: 'Role is required',
  }),
  privacyConsent: z.boolean().refine((val) => val === true, {
    message: 'You must accept the privacy policy',
  }),
  marketingConsent: z.boolean().optional(),
});

const hasMatchingPasswords = (data: {
  password: string;
  confirmPassword: string;
}) => data.password === data.confirmPassword;

const PASSWORD_MISMATCH = {
  message: "Passwords don't match",
  path: ['confirmPassword'],
};

export const registerSchema = registerFields.refine(
  hasMatchingPasswords,
  PASSWORD_MISMATCH
);

export const resetPasswordSchema = registerFields
  .pick({ password: true, confirmPassword: true })
  .refine(hasMatchingPasswords, PASSWORD_MISMATCH);

export const changePasswordSchema = registerFields
  .pick({ password: true, confirmPassword: true })
  .extend({
    currentPassword: z.string().min(1, 'Enter your current password'),
  })
  .refine(hasMatchingPasswords, PASSWORD_MISMATCH);

export type RegisterFormData = z.infer<typeof registerSchema>;

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
