import { z } from 'zod';

export const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters.')
    .max(200, 'Subject must not exceed 200 characters.'),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(10000, 'Description must not exceed 10,000 characters.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;

export const assignTicketSchema = z.object({
  assigneeUserId: z.string().min(1, 'Please select a support agent.'),
  note: z
    .string()
    .max(1000, 'Assignment note must not exceed 1,000 characters.')
    .optional(),
});

export type AssignTicketFormValues = z.infer<typeof assignTicketSchema>;

export const updatePrioritySchema = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  reason: z
    .string()
    .max(500, 'Reason must not exceed 500 characters.')
    .optional(),
});

export type UpdatePriorityFormValues = z.infer<typeof updatePrioritySchema>;
