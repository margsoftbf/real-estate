import { z } from 'zod';

export const inquirySchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  senderEmail: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .max(255, 'Email is too long'),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(2000, 'Message is too long'),
});

export type InquiryFormData = z.infer<typeof inquirySchema>;
