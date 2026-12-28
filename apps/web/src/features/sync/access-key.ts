import { ACCESS_KEY_PATTERN } from '@product-scan/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta, setMeta } from '../../db/meta-repository.ts';
import { syncEngine } from './start-sync.ts';

export type SaveKeyResult = 'accepted' | 'rejected' | 'unverified' | 'invalid';

/** Undefined while loading, empty when there is none. */
export function useAccessKey(): string | undefined {
  return useLiveQuery(async () => (await getMeta('accessKey')) ?? '');
}

/** Saves the key and tries it right away. */
export async function saveAccessKey(input: string): Promise<SaveKeyResult> {
  const key = input.trim();
  if (key !== '' && !ACCESS_KEY_PATTERN.test(key)) return 'invalid';

  await setMeta('accessKey', key);
  await syncEngine.syncNow();
  const { failure } = syncEngine.getState();
  if (failure === null) return 'accepted';
  return failure === 'unauthorized' ? 'rejected' : 'unverified';
}
