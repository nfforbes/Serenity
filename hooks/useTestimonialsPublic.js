'use client';

import { useEffect, useState } from 'react';

let cached = null;
let inflight = null;

async function fetchTestimonialsPublic() {
  if (cached) return cached;
  if (inflight) return inflight;
  inflight = fetch('/api/testimonials', { cache: 'no-store' })
    .then(async (res) => {
      const data = await res.json();
      const next = {
        enabled: Boolean(data.enabled),
        items: Array.isArray(data.items) ? data.items : [],
      };
      cached = next;
      return next;
    })
    .catch(() => ({ enabled: false, items: [] }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function invalidateTestimonialsPublicCache() {
  cached = null;
}

/**
 * Public testimonials payload for nav + /testimonials page.
 */
export function useTestimonialsPublic() {
  const [state, setState] = useState(() => cached || { enabled: false, items: [] });
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTestimonialsPublic().then((next) => {
      if (!cancelled) {
        setState(next);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { ...state, loading };
}
