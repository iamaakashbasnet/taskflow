import { z } from 'zod';

const emailSchema = z.string().trim().max(255).pipe(z.email());

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(120, 'Name must be at most 120 characters')
      .optional(),
    email: emailSchema.optional(),
  })
  .refine((value) => value.name !== undefined || value.email !== undefined, {
    message: 'Provide at least one field to update',
  });

export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;
