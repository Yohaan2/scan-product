import { Link } from 'react-router';
import { Icon } from '../../shared/components/icon.tsx';
import { NOTICE_BACKGROUNDS } from '../../shared/components/notice-styles.ts';
import { describeSyncStatus } from './sync-status.ts';
import { useSyncState, useSyncSummary } from './use-sync.ts';

/** Always visible at the top. Its height is reserved so that nothing moves when it appears. */
export function SyncIndicator() {
  const state = useSyncState();
  const summary = useSyncSummary();
  const status = summary && describeSyncStatus(state, summary);

  return (
    <div className="flex h-9 shrink-0 items-end px-4">
      {status !== undefined && (
        <Link
          to="/ajustes"
          className={`flex items-center gap-1.5 rounded-control px-2.5 py-1 text-sm ${NOTICE_BACKGROUNDS[status.tone]}`}
        >
          <Icon name={status.icon} className="size-4" />
          {status.label}
        </Link>
      )}
    </div>
  );
}
