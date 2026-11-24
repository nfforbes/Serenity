'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DEFAULT_FEATURE_FLAGS } from '../lib/feature-flags-shared';

let cached = null;
let inflight = null;

async function fetchFeatureFlags() {
  if (cached) return cached;
  if (inflight) return inflight;
  inflight = fetch('/api/features', { cache: 'no-store' })
    .then(async (res) => {
      const data = await res.json();
      const flags = { ...DEFAULT_FEATURE_FLAGS, ...(data.flags || {}) };
      cached = flags;
      return flags;
    })
    .catch(() => ({ ...DEFAULT_FEATURE_FLAGS }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function invalidateFeatureFlagsCache() {
  cached = null;
}

/**
 * Client hook for feature toggles (nav, WhatsApp, page gates).
 */
export function useFeatureFlags() {
  const [flags, setFlags] = useState(() => cached || { ...DEFAULT_FEATURE_FLAGS });
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchFeatureFlags().then((next) => {
      if (!cancelled) {
        setFlags(next);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isEnabled = (key) => {
    if (!(key in DEFAULT_FEATURE_FLAGS)) return true;
    return flags[key] !== false;
  };

  return { flags, loading, isEnabled };
}

/**
 * Redirect away when a feature is disabled. Returns { allowed, loading }.
 */
export function useRequireFeature(key, redirectTo = '/dashboard') {
  const router = useRouter();
  const { flags, loading, isEnabled } = useFeatureFlags();
  const enabled = isEnabled(key);
  const allowed = !loading && enabled;

  useEffect(() => {
    if (loading) return;
    if (!enabled) {
      router.replace(redirectTo);
    }
  }, [loading, enabled, key, redirectTo, router]);

  return { allowed, loading, flags, isEnabled };
}
