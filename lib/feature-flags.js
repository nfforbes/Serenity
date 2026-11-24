import { NextResponse } from 'next/server';
import { getSetting, setSetting } from './settings';
import {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAG_DEFS,
  PATH_FEATURE_FLAGS,
  parseFeatureFlags,
  featureKeyForPath,
} from './feature-flags-shared';

export {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAG_DEFS,
  PATH_FEATURE_FLAGS,
  parseFeatureFlags,
  featureKeyForPath,
};

export const FEATURE_FLAGS_SETTING_KEY = 'feature_flags';

export async function getFeatureFlags() {
  const doc = await getSetting(FEATURE_FLAGS_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(FEATURE_FLAGS_SETTING_KEY, JSON.stringify(DEFAULT_FEATURE_FLAGS));
    return { ...DEFAULT_FEATURE_FLAGS };
  }
  return parseFeatureFlags(doc.value);
}

export async function saveFeatureFlags(updates = {}) {
  const existing = await getFeatureFlags();
  const next = parseFeatureFlags({ ...existing, ...updates });
  await setSetting(FEATURE_FLAGS_SETTING_KEY, JSON.stringify(next));
  return next;
}

export async function isFeatureEnabled(key) {
  const flags = await getFeatureFlags();
  if (!(key in DEFAULT_FEATURE_FLAGS)) return true;
  return flags[key] !== false;
}

/**
 * API helper — returns a 403 NextResponse when the feature is off, else null.
 */
export async function featureDisabledResponse(key) {
  if (await isFeatureEnabled(key)) return null;
  return NextResponse.json(
    { error: 'This feature is currently disabled' },
    { status: 403 }
  );
}
