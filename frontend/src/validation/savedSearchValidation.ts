import { z } from 'zod';

export const savedSearchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
});

export type SavedSearchFormData = z.infer<typeof savedSearchSchema>;
