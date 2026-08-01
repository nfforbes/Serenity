'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_SITE_BRANDING,
  toSiteBrandingPublicView,
} from '../lib/site-branding-shared';

let cached = null;
let inflight = null;

async function fetchSiteBranding() {
  if (cached) return cached;
  if (inflight) return inflight;
  inflight = fetch('/api/site', { cache: 'no-store' })
    .then(async (res) => {
      const data = await res.json();
      const site = toSiteBrandingPublicView(data.site || DEFAULT_SITE_BRANDING);
      cached = site;
      return site;
    })
    .catch(() => toSiteBrandingPublicView(DEFAULT_SITE_BRANDING))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function invalidateSiteBrandingCache() {
  cached = null;
}

/**
 * Client hook for configurable contact info, tagline, and footer blurb.
 */
export function useSiteBranding() {
  const [site, setSite] = useState(
    () => cached || toSiteBrandingPublicView(DEFAULT_SITE_BRANDING)
  );
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchSiteBranding().then((next) => {
      if (!cancelled) {
        setSite(next);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { ...site, loading };
}
