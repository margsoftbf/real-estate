import { z } from 'zod';

export const blockListingSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Reason is required')
    .max(500, 'Reason is too long'),
});

export type BlockListingFormData = z.infer<typeof blockListingSchema>;
