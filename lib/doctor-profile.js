import { getUsersCollection, getUserById } from './users';
import { hasAnyRole, normalizeRoles } from './roles';
import { slugifyTitle } from './blog-slug';
import {
  DOCTOR_PROFILE_SOCIAL_PLATFORMS,
  DOCTOR_MEDIA_KINDS,
} from './doctor-profile-constants';

export { DOCTOR_PROFILE_SOCIAL_PLATFORMS, DOCTOR_MEDIA_KINDS };

export const EMPTY_DOCTOR_PROFILE = {
  published: false,
  slug: '',
  displayName: '',
  title: '',
  headline: '',
  bio: '',
  credentials: [],
  specialties: [],
  photoUrl: '',
  socialLinks: [],
  mediaLinks: [],
  gallery: [],
};

function cleanUrl(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return `https://${s}`;
}

function normalizeCredential(raw) {
  if (typeof raw === 'string') {
    const label = raw.trim();
    return label ? { label, detail: '' } : null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const label = String(raw.label || raw.name || '').trim();
  if (!label) return null;
  return {
    label,
    detail: String(raw.detail || raw.issuer || '').trim(),
  };
}

function normalizeSocial(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = cleanUrl(raw.url);
  if (!url) return null;
  const platform = String(raw.platform || 'other').trim().toLowerCase() || 'other';
  return {
    platform,
    url,
    label: String(raw.label || '').trim(),
  };
}

function normalizeMedia(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = cleanUrl(raw.url);
  if (!url) return null;
  const kind = String(raw.kind || 'other').trim().toLowerCase() || 'other';
  return {
    title: String(raw.title || '').trim() || 'Media',
    url,
    kind,
  };
}

function normalizeGalleryItem(raw) {
  if (typeof raw === 'string') {
    const url = String(raw).trim();
    return url ? { url, caption: '' } : null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const url = String(raw.url || '').trim();
  if (!url) return null;
  return {
    url,
    caption: String(raw.caption || '').trim(),
  };
}

/**
 * @param {unknown} raw
 * @param {{ displayNameFallback?: string }} [opts]
 */
export function normalizeDoctorProfile(raw, opts = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const credentials = Array.isArray(src.credentials)
    ? src.credentials.map(normalizeCredential).filter(Boolean)
    : [];
  const specialties = Array.isArray(src.specialties)
    ? src.specialties.map((s) => String(s || '').trim()).filter(Boolean)
    : typeof src.specialties === 'string'
      ? src.specialties
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  const socialLinks = Array.isArray(src.socialLinks)
    ? src.socialLinks.map(normalizeSocial).filter(Boolean)
    : [];
  const mediaLinks = Array.isArray(src.mediaLinks)
    ? src.mediaLinks.map(normalizeMedia).filter(Boolean)
    : [];
  const gallery = Array.isArray(src.gallery)
    ? src.gallery.map(normalizeGalleryItem).filter(Boolean)
    : [];

  let slug = String(src.slug || '')
    .trim()
    .toLowerCase();
  if (slug) slug = slugifyTitle(slug);

  return {
    published: src.published === true,
    slug,
    displayName: String(src.displayName || opts.displayNameFallback || '').trim(),
    title: String(src.title || '').trim(),
    headline: String(src.headline || '').trim(),
    bio: String(src.bio || '').trim(),
    credentials,
    specialties,
    photoUrl: String(src.photoUrl || '').trim(),
    socialLinks,
    mediaLinks,
    gallery,
  };
}

/** Safe for doctor/admin editors (includes unpublished). */
export function toDoctorProfileAdminView(doc) {
  const profile = normalizeDoctorProfile(doc?.profile, {
    displayNameFallback: doc?.calendar?.displayName || doc?.name || '',
  });
  return {
    ...profile,
    publicPath: profile.slug ? `/about/doctors/${profile.slug}` : null,
    userId: doc?.userId || null,
    email: doc?.email || null,
  };
}

/** Safe for public pages. */
export function toDoctorProfilePublicView(doc) {
  const profile = normalizeDoctorProfile(doc?.profile, {
    displayNameFallback: doc?.calendar?.displayName || doc?.name || '',
  });
  if (!profile.published || !profile.slug) return null;
  return {
    slug: profile.slug,
    displayName: profile.displayName || 'Doctor',
    title: profile.title,
    headline: profile.headline,
    bio: profile.bio,
    credentials: profile.credentials,
    specialties: profile.specialties,
    photoUrl: profile.photoUrl || doc?.picture || '',
    socialLinks: profile.socialLinks,
    mediaLinks: profile.mediaLinks,
    gallery: profile.gallery,
    publicPath: `/about/doctors/${profile.slug}`,
    bookingLabel: doc?.calendar?.bookingLabel || '',
  };
}

async function ensureProfileSlugIndex(collection) {
  try {
    await collection.createIndex(
      { 'profile.slug': 1 },
      { unique: true, sparse: true, name: 'profile_slug_unique' }
    );
  } catch {
    /* ignore */
  }
}

export async function allocateDoctorProfileSlug(baseName, excludeUserId = null) {
  const collection = await getUsersCollection();
  await ensureProfileSlugIndex(collection);
  const base = slugifyTitle(baseName || 'doctor');
  let slug = base;
  let n = 0;
  for (;;) {
    const existing = await collection.findOne({ 'profile.slug': slug });
    if (!existing || (excludeUserId && existing.userId === excludeUserId)) {
      return slug;
    }
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function getDoctorProfileForUser(userId) {
  const doc = await getUserById(userId);
  if (!doc) return null;
  if (!hasAnyRole(normalizeRoles(doc.roles), ['Doctor'])) {
    return null;
  }
  return toDoctorProfileAdminView(doc);
}

export async function saveDoctorProfile(userId, updates = {}) {
  const collection = await getUsersCollection();
  const doc = await collection.findOne({ userId });
  if (!doc) throw new Error('User not found');
  if (!hasAnyRole(normalizeRoles(doc.roles), ['Doctor'])) {
    throw new Error('User does not have the Doctor role');
  }

  const existing = normalizeDoctorProfile(doc.profile, {
    displayNameFallback: doc.calendar?.displayName || doc.name || '',
  });
  const merged = normalizeDoctorProfile(
    {
      ...existing,
      ...updates,
      credentials:
        updates.credentials !== undefined ? updates.credentials : existing.credentials,
      specialties:
        updates.specialties !== undefined ? updates.specialties : existing.specialties,
      socialLinks:
        updates.socialLinks !== undefined ? updates.socialLinks : existing.socialLinks,
      mediaLinks:
        updates.mediaLinks !== undefined ? updates.mediaLinks : existing.mediaLinks,
      gallery: updates.gallery !== undefined ? updates.gallery : existing.gallery,
    },
    { displayNameFallback: doc.calendar?.displayName || doc.name || '' }
  );

  if (!merged.displayName) {
    merged.displayName = doc.name || doc.email || 'Doctor';
  }

  if (merged.published && !merged.slug) {
    merged.slug = await allocateDoctorProfileSlug(merged.displayName, userId);
  } else if (merged.slug) {
    merged.slug = await allocateDoctorProfileSlug(merged.slug, userId);
  }

  if (merged.published && !merged.slug) {
    throw new Error('A URL slug is required to publish a doctor profile');
  }

  // Omit empty slug so sparse unique index is not filled with nulls
  const profileToStore = { ...merged };
  if (!profileToStore.slug) {
    delete profileToStore.slug;
  }

  await collection.updateOne(
    { userId },
    {
      $set: {
        profile: profileToStore,
        updatedAt: new Date(),
      },
    }
  );

  const next = await collection.findOne({ userId });
  return toDoctorProfileAdminView(next);
}

export async function listPublishedDoctorProfiles() {
  const collection = await getUsersCollection();
  await ensureProfileSlugIndex(collection);
  const docs = await collection
    .find({
      'profile.published': true,
      'profile.slug': { $type: 'string', $ne: '' },
    })
    .toArray();

  return docs
    .filter((d) => hasAnyRole(normalizeRoles(d.roles), ['Doctor']))
    .map(toDoctorProfilePublicView)
    .filter(Boolean)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function getPublishedDoctorBySlug(slug) {
  const normalized = slugifyTitle(String(slug || ''));
  if (!normalized) return null;
  const collection = await getUsersCollection();
  const doc = await collection.findOne({ 'profile.slug': normalized });
  if (!doc || !hasAnyRole(normalizeRoles(doc.roles), ['Doctor'])) return null;
  return toDoctorProfilePublicView(doc);
}
