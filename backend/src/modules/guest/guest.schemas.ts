import { z } from "zod";

export const guestResponseSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
});

export type GuestResponse = z.infer<typeof guestResponseSchema>;
