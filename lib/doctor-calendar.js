import { getCalendarConfig } from './calendar-config';
import { getUsersCollection, getUserById } from './users';
import { normalizeRoles, hasAnyRole } from './roles';
import { isMaskedSecret, maskSecret } from './settings';
import { normalizeDoctorProfile } from './doctor-profile';

/**
 * Per-doctor calendar overrides stored on the Mongo user document as `calendar`.
 * Merged with org `settings.calendar_config` for booking.
 */
export function normalizeDoctorCalendar(raw = {}) {
  return {
    enabled: raw?.enabled !== false,
    displayName: String(raw?.displayName || '').trim(),
    bookingUrl: String(raw?.bookingUrl || '').trim(),
    eventTypeUrl: String(raw?.eventTypeUrl || '').trim(),
    eventTypeUri: String(raw?.eventTypeUri || '').trim(),
    bookingLabel: String(raw?.bookingLabel || '').trim(),
    apiToken: typeof raw?.apiToken === 'string' ? raw.apiToken : '',
  };
}

export function toDoctorCalendarAdminView(calendar) {
  const c = normalizeDoctorCalendar(calendar);
  return {
    enabled: c.enabled,
    displayName: c.displayName,
    bookingUrl: c.bookingUrl,
    eventTypeUrl: c.eventTypeUrl,
    eventTypeUri: c.eventTypeUri,
    bookingLabel: c.bookingLabel,
    apiToken: maskSecret(c.apiToken) || '',
    hasApiToken: Boolean(c.apiToken),
  };
}

/**
 * Merge org calendar defaults with a doctor's overrides.
 * Doctor apiToken falls back to org token; event type prefers doctor fields.
 */
export function mergeDoctorCalendarConfig(orgConfig, doctorDoc) {
  const org = orgConfig || {};
  const cal = normalizeDoctorCalendar(doctorDoc?.calendar);
  const bookingUrl = cal.bookingUrl || org.bookingUrl || '';
  const eventTypeUrl = cal.eventTypeUrl || cal.bookingUrl || org.eventTypeUrl || org.bookingUrl || '';
  const eventTypeUri = cal.eventTypeUri || org.eventTypeUri || '';
  const apiToken = cal.apiToken || org.apiToken || '';

  return {
    provider: org.provider || 'calendly',
    bookingUrl,
    eventTypeUrl,
    eventTypeUri,
    bookingLabel:
      cal.bookingLabel ||
      org.bookingLabel ||
      'Book an appointment',
    enabled: cal.enabled !== false && org.enabled !== false,
    apiToken,
    webhookSigningKey: org.webhookSigningKey || '',
    doctorId: doctorDoc?.userId || null,
    doctorName:
      cal.displayName ||
      doctorDoc?.name ||
      doctorDoc?.nickname ||
      doctorDoc?.email ||
      'Doctor',
  };
}

/**
 * Resolve calendar config for a doctor (or org default if no doctorId).
 */
export async function getCalendarConfigForDoctor(doctorId) {
  const org = await getCalendarConfig();
  if (!doctorId) {
    return {
      ...org,
      doctorId: null,
      doctorName: null,
    };
  }

  const doctor = await getUserById(doctorId);
  if (!doctor) {
    throw new Error('Doctor not found');
  }
  if (!hasAnyRole(normalizeRoles(doctor.roles), ['Doctor'])) {
    throw new Error('Selected user is not a Doctor');
  }

  return mergeDoctorCalendarConfig(org, doctor);
}

/**
 * Doctors who can be booked (have Doctor role, calendar enabled, and enough Calendly config).
 */
export async function listBookableDoctors() {
  const org = await getCalendarConfig();
  const collection = await getUsersCollection();
  const docs = await collection
    .find({
      roles: { $in: ['Doctor'] },
      blocked: { $ne: true },
    })
    .sort({ name: 1 })
    .toArray();

  return docs
    .map((doc) => {
      const merged = mergeDoctorCalendarConfig(org, doc);
      const cal = normalizeDoctorCalendar(doc.calendar);
      const bookable =
        merged.enabled &&
        Boolean(merged.apiToken) &&
        Boolean(merged.eventTypeUri || merged.eventTypeUrl || merged.bookingUrl);
      return {
        doctorId: doc.userId,
        name: merged.doctorName,
        email: doc.email || '',
        bookingLabel: merged.bookingLabel,
        enabled: cal.enabled !== false,
        bookable,
        hasOwnToken: Boolean(cal.apiToken),
        hasEventTypeUri: Boolean(cal.eventTypeUri || merged.eventTypeUri),
      };
    })
    .filter((d) => d.enabled);
}

/**
 * Public marketing booking list: doctors with an enabled calendar + booking URL.
 * Does not require Calendly API tokens (those are for authenticated /schedule).
 */
export async function listPublicBookingDoctors() {
  const org = await getCalendarConfig();
  const collection = await getUsersCollection();
  const docs = await collection
    .find({
      roles: { $in: ['Doctor'] },
      blocked: { $ne: true },
    })
    .sort({ name: 1 })
    .toArray();

  const doctors = docs
    .map((doc) => {
      const cal = normalizeDoctorCalendar(doc.calendar);
      if (cal.enabled === false) return null;
      const bookingUrl = cal.bookingUrl || cal.eventTypeUrl || '';
      if (!bookingUrl) return null;

      const profile = normalizeDoctorProfile(doc.profile, {
        displayNameFallback: cal.displayName || doc.name || doc.nickname || '',
      });
      const name =
        cal.displayName ||
        profile.displayName ||
        doc.name ||
        doc.nickname ||
        doc.email ||
        'Doctor';

      return {
        doctorId: doc.userId,
        name,
        title: profile.title || '',
        headline: profile.headline || '',
        photoUrl: profile.photoUrl || doc.picture || '',
        bookingUrl,
        bookingLabel:
          cal.bookingLabel || org.bookingLabel || 'Book an appointment',
        profilePath:
          profile.published && profile.slug
            ? `/about/doctors/${profile.slug}`
            : null,
      };
    })
    .filter(Boolean);

  const orgBookingUrl = String(org?.bookingUrl || '').trim();
  return {
    doctors,
    orgFallback:
      doctors.length === 0 && orgBookingUrl
        ? {
            name: 'Serenitì by LuKaria',
            title: '',
            headline: '',
            photoUrl: '',
            bookingUrl: orgBookingUrl,
            bookingLabel: org.bookingLabel || 'Book an appointment',
            profilePath: null,
            doctorId: null,
          }
        : null,
  };
}

export async function saveDoctorCalendar(userId, updates = {}) {
  const existing = await getUserById(userId);
  if (!existing) throw new Error('User not found');
  if (!hasAnyRole(normalizeRoles(existing.roles), ['Doctor'])) {
    throw new Error('Calendar settings are only available for users with the Doctor role');
  }

  const current = normalizeDoctorCalendar(existing.calendar);
  const next = normalizeDoctorCalendar({
    ...current,
    ...updates,
    apiToken:
      typeof updates.apiToken === 'string' &&
      updates.apiToken.trim() &&
      !isMaskedSecret(updates.apiToken)
        ? updates.apiToken.trim()
        : current.apiToken,
  });

  if (typeof updates.enabled === 'boolean') {
    next.enabled = updates.enabled;
  }

  const collection = await getUsersCollection();
  await collection.updateOne(
    { userId },
    { $set: { calendar: next, updatedAt: new Date() } }
  );

  const doc = await getUserById(userId);
  return toDoctorCalendarAdminView(doc.calendar);
}
