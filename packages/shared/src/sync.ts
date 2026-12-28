import { z } from 'zod';
import { productSchema } from './product.ts';

/** Keeps each request small; a client with more pending changes sends several batches. */
export const MAX_SYNC_CHANGES = 200;

const cursorSchema = z.int().min(0);

export const syncRequestSchema = z.object({
  cursor: cursorSchema,
  changes: z.array(productSchema).max(MAX_SYNC_CHANGES),
});

export const syncResultStatusSchema = z.enum(['applied', 'stale', 'merged', 'conflict']);

export const syncResultSchema = z.object({
  /** The id the client sent. With `merged`, `product.id` is a different one. */
  id: z.uuid(),
  status: syncResultStatusSchema,
  /** The definitive row on the server. */
  product: productSchema,
});

export const syncResponseSchema = z.object({
  results: z.array(syncResultSchema),
  products: z.array(productSchema),
  nextCursor: cursorSchema,
});

export type SyncRequest = z.infer<typeof syncRequestSchema>;
export type SyncResultStatus = z.infer<typeof syncResultStatusSchema>;
export type SyncResult = z.infer<typeof syncResultSchema>;
export type SyncResponse = z.infer<typeof syncResponseSchema>;
