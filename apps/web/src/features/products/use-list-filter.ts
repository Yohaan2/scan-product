import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Keeps the search in the URL, so that coming back from a product finds the same list. The
 * input reads local state because the router updates too late for a text field.
 */
export function useListFilter() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [onlyWithoutBarcode, setOnlyWithoutBarcode] = useState(params.has('sinCodigo'));

  useEffect(() => {
    const next = new URLSearchParams();
    if (search !== '') next.set('q', search);
    if (onlyWithoutBarcode) next.set('sinCodigo', '1');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }, [search, onlyWithoutBarcode, params, setParams]);

  return { search, setSearch, onlyWithoutBarcode, setOnlyWithoutBarcode };
}
