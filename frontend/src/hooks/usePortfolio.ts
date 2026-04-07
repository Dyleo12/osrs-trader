import { useEffect, useCallback } from 'react';
import { getPortfolio } from '../lib/api';
import { useStore } from '../lib/store';

export function usePortfolio() {
  const { setPortfolio, portfolio } = useStore();

  const refresh = useCallback(async () => {
    try {
      const res = await getPortfolio();
      setPortfolio(res.data);
    } catch {
      setPortfolio(null);
    }
  }, [setPortfolio]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { portfolio, refresh };
}
