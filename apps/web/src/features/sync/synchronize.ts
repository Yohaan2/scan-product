import {
  MAX_SYNC_CHANGES,
  syncRequestSchema,
  syncResponseSchema,
  type SyncRequest,
  type SyncResponse,
} from '@product-scan/shared';
import { applySyncResponse, readPendingSync } from '../../db/sync-repository.ts';
import { requestApi } from '../../shared/api-client.ts';

type SendSync = (request: SyncRequest) => Promise<SyncResponse>;

const sendSync: SendSync = (body) =>
  requestApi({
    method: 'POST',
    path: '/api/sync',
    body,
    responseSchema: syncResponseSchema,
  });

/** Sends what is pending, in batches, and receives what changed on the other phones. */
export async function synchronize(send: SendSync = sendSync): Promise<void> {
  let sentCount: number;
  do {
    const { cursor, changes } = await readPendingSync();
    // The schema also drops the fields that only exist on the phone.
    const response = await send(syncRequestSchema.parse({ cursor, changes }));
    await applySyncResponse(changes, response);
    sentCount = changes.length;
  } while (sentCount === MAX_SYNC_CHANGES);
}
