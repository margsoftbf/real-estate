import { z } from 'zod';

export const applicationSchema = z.object({
  applicantName: z.string().trim().min(1, 'Name is required').max(100),
  applicantEmail: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  applicantPhone: z.string().trim().max(30, 'Phone number is too long'),
  preferredMoveInDate: z.string(),
  message: z.string().trim().max(2000, 'Message is too long'),
});

export const signedInApplicationSchema = applicationSchema.extend({
  applicantName: z.string(),
  applicantEmail: z.string(),
});

export type ApplicationFormData = z.infer<typeof applicationSchema>;
