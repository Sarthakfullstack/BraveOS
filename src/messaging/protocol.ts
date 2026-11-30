import { z } from 'zod';

export const RuntimeMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('PING') }),
  z.object({ type: z.literal('OPEN_PALETTE') }),
  z.object({ type: z.literal('OPEN_NEWTAB') }),
  z.object({ type: z.literal('GET_EXTENSION_STATUS') }),
]);

export type RuntimeMessage = z.infer<typeof RuntimeMessageSchema>;

export const ExtensionStatusResponseSchema = z.object({
  ok: z.literal(true),
  version: z.string(),
  isExtensionContext: z.boolean(),
  timestamp: z.number(),
});

export type ExtensionStatusResponse = z.infer<typeof ExtensionStatusResponseSchema>;

export interface RuntimeAckResponse {
  ok: boolean;
  error?: string;
}
