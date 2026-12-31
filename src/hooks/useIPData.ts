import { useState, useEffect } from 'react';
import { API_CONFIG, apiFetch, tryFetch, type Outcome } from '@/config/api';
import type { IPResponse, GeoResponse, SecurityResponse } from '@/types/api';

export interface IPData {
  ip: string;
  geo: Outcome<GeoResponse>;
  security: Outcome<SecurityResponse>;
}

/** The visitor's IP address, with its location and security signals when they are available. */
export function useIPData() {
  const [data, setData] = useState<IPData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchIPData = async () => {
      try {
        const { ipv4: ip } = await apiFetch<IPResponse>(API_CONFIG.endpoints.ip);
        if (!isMounted) return;
        if (!ip || ip === '::1' || ip === '127.0.0.1' || ip === 'Unknown') {
          throw new Error('Unable to detect your public IP address');
        }

        // Missing location or security data must not hide the address
        const [geo, security] = await Promise.all([
          tryFetch<GeoResponse>(API_CONFIG.endpoints.geo(ip)),
          tryFetch<SecurityResponse>(API_CONFIG.endpoints.security(ip)),
        ]);
        if (isMounted) setData({ ip, geo, security });
      } catch (err) {
        if (!isMounted) return;
        console.error('useIPData error:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch IP data'));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchIPData();

    return () => {
      isMounted = false;
    };
  }, []);

  return { data, isLoading, error };
}
