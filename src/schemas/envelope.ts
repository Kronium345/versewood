import { z, type ZodType } from 'zod';

/** `{ "data": ... }` on success. */
export function successEnvelope<T extends ZodType>(data: T) {
  return z.object({ data });
}

/** `{ "error": { code, message, requestId } }` on failure; `message` is safe to show. */
export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    requestId: z.string().min(1),
  }),
});

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;
