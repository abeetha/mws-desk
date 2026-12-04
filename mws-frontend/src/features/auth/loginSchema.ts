import { z } from 'zod';

export const loginSchema = z.object({
  tenantSlug: z
    .string()
    .trim()
    .min(1, 'Tenant slug is required.')
    .max(64, 'Tenant slug must not exceed 64 characters.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/i,
      'Tenant slug must contain lowercase letters, numbers, or hyphens (e.g. acme).'
    ),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.')
    .max(255, 'Email must not exceed 255 characters.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(255, 'Password must not exceed 255 characters.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
