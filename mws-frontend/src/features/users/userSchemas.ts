import { z } from 'zod';

export const createTenantUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(150, 'Full name must not exceed 150 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.')
    .max(255, 'Email must not exceed 255 characters.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must not exceed 128 characters.'),
  role: z.enum(['TENANT_ADMIN', 'AGENT', 'REQUESTER']),
});

export type CreateTenantUserFormValues = z.infer<typeof createTenantUserSchema>;
