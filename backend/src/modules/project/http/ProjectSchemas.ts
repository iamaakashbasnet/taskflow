import { z } from 'zod';

const uuidSchema = z.uuid();

export const projectIdParamsSchema = z.object({
  projectId: uuidSchema,
});

export const projectMemberParamsSchema = z.object({
  projectId: uuidSchema,
  userId: uuidSchema,
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160, 'Name must be at most 160 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters')
    .nullable()
    .optional(),
});

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(160, 'Name must be at most 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be at most 2000 characters')
      .nullable()
      .optional(),
  })
  .refine((value) => value.name !== undefined || value.description !== undefined, {
    message: 'Provide at least one field to update',
  });

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(160).optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const addProjectMemberSchema = z
  .object({
    userId: uuidSchema.optional(),
    email: z.string().trim().max(255).pipe(z.email()).optional(),
  })
  .refine((value) => value.userId !== undefined || value.email !== undefined, {
    message: 'Provide a userId or email',
  });

export type ProjectIdParams = z.infer<typeof projectIdParamsSchema>;
export type ProjectMemberParams = z.infer<typeof projectMemberParamsSchema>;
export type CreateProjectRequest = z.infer<typeof createProjectSchema>;
export type UpdateProjectRequest = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
export type AddProjectMemberRequest = z.infer<typeof addProjectMemberSchema>;
