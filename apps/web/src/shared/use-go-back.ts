import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** Returns to the previous screen, or to `fallback` when the app was opened right here. */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  const isFirstScreen = useLocation().key === 'default';

  return useCallback(() => {
    if (isFirstScreen) void navigate(fallback, { replace: true });
    else void navigate(-1);
  }, [navigate, isFirstScreen, fallback]);
}
