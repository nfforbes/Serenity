import { ObjectId } from 'mongodb';
import { getCollection } from './mongodb';

export const APPOINTMENTS_COLLECTION = 'appointments';

export const APPOINTMENT_STATUSES = {
  SCHEDULED: 'scheduled',
  CANCELED: 'canceled',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
};

let indexesEnsured = false;

/**
 * @returns {Promise<import('mongodb').Collection>}
 */
export async function getAppointmentsCollection() {
  const collection = await getCollection(APPOINTMENTS_COLLECTION);
  if (!indexesEnsured) {
    indexesEnsured = true;
    Promise.all([
      collection.createIndex({ patientId: 1, startTime: -1 }),
      collection.createIndex({ doctorId: 1, startTime: -1 }),
      collection.createIndex(
        { calendlyInviteeUri: 1 },
        { unique: true, sparse: true }
      ),
      collection.createIndex({ status: 1, startTime: 1 }),
      collection.createIndex({ userId: 1 }),
    ]).catch((err) => {
      console.warn('[appointments] index ensure failed:', err.message);
    });
  }
  return collection;
}

export function toAppointmentView(doc) {
  if (!doc) return null;
  const startTime = doc.startTime ? new Date(doc.startTime) : null;
  const endTime = doc.endTime ? new Date(doc.endTime) : null;
  const now = new Date();
  let status = doc.status || APPOINTMENT_STATUSES.SCHEDULED;
  if (
    status === APPOINTMENT_STATUSES.SCHEDULED &&
    endTime &&
    endTime < now
  ) {
    status = APPOINTMENT_STATUSES.COMPLETED;
  }

  return {
    id: doc._id?.toString?.() || String(doc._id),
    patientId: doc.patientId || doc.userId || null,
    patientEmail: doc.patientEmail || doc.userEmail || null,
    patientName: doc.patientName || doc.userName || null,
    doctorId: doc.doctorId || null,
    providerName: doc.providerName || doc.provider || null,
    calendlyEventUri: doc.calendlyEventUri || null,
    calendlyInviteeUri: doc.calendlyInviteeUri || null,
    calendlyEventUuid: doc.calendlyEventUuid || null,
    startTime: startTime ? startTime.toISOString() : null,
    endTime: endTime ? endTime.toISOString() : null,
    status,
    meetingUrl: doc.meetingUrl || null,
    cancelUrl: doc.cancelUrl || null,
    rescheduleUrl: doc.rescheduleUrl || null,
    timezone: doc.timezone || null,
    eventTypeName: doc.eventTypeName || doc.type || null,
    remindersSent: doc.remindersSent || { h24: false, h1: false },
    rescheduleRequested: Boolean(doc.rescheduleRequested),
    rescheduleRequestedAt: doc.rescheduleRequestedAt || null,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
    legacy: Boolean(doc.legacy || (!doc.calendlyInviteeUri && doc.userId)),
  };
}

function parseLegacyStart(doc) {
  if (doc?.rawData?.startDate) {
    const d = new Date(doc.rawData.startDate);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (doc?.date && doc?.time) {
    const d = new Date(`${doc.date}T${normalizeTime(doc.time)}`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (doc?.date) {
    const d = new Date(doc.date);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

function normalizeTime(timeStr) {
  if (!timeStr) return '12:00:00';
  const cleaned = String(timeStr).trim();
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(cleaned)) {
    const parts = cleaned.split(':');
    const h = parts[0].padStart(2, '0');
    const m = parts[1] || '00';
    const s = parts[2] || '00';
    return `${h}:${m}:${s}`;
  }
  const d = new Date(`1970-01-01T${cleaned}`);
  if (!Number.isNaN(d.getTime())) {
    return d.toISOString().slice(11, 19);
  }
  return '12:00:00';
}

function parseLegacyEnd(doc, startTime) {
  if (doc?.rawData?.endDate) {
    const d = new Date(doc.rawData.endDate);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (startTime && doc?.length) {
    const minutes = parseInt(doc.length, 10);
    if (!Number.isNaN(minutes)) {
      return new Date(startTime.getTime() + minutes * 60 * 1000);
    }
  }
  if (startTime) {
    return new Date(startTime.getTime() + 60 * 60 * 1000);
  }
  return null;
}

/**
 * Migrate legacy one-doc-per-user CarePatron appointments into the multi-event shape.
 * Idempotent: skips docs that already have patientId + calendlyInviteeUri or legacyMigrated.
 */
export async function migrateLegacyAppointments() {
  const collection = await getAppointmentsCollection();
  const cursor = collection.find({
    userId: { $exists: true, $ne: null },
    legacyMigrated: { $ne: true },
    calendlyInviteeUri: { $exists: false },
  });

  let migrated = 0;
  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    const startTime = parseLegacyStart(doc);
    const endTime = parseLegacyEnd(doc, startTime);
    const status =
      doc.status === 'canceled' || doc.status === 'cancelled'
        ? APPOINTMENT_STATUSES.CANCELED
        : doc.isScheduled === false
          ? APPOINTMENT_STATUSES.CANCELED
          : APPOINTMENT_STATUSES.SCHEDULED;

    await collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          patientId: doc.patientId || doc.userId,
          patientEmail: doc.patientEmail || doc.userEmail || null,
          patientName: doc.patientName || doc.userName || null,
          providerName: doc.providerName || doc.provider || null,
          startTime: startTime || null,
          endTime: endTime || null,
          status,
          meetingUrl: doc.meetingUrl || null,
          cancelUrl: doc.cancelUrl || null,
          rescheduleUrl: doc.rescheduleUrl || null,
          eventTypeName: doc.eventTypeName || doc.type || 'consultation',
          remindersSent: doc.remindersSent || { h24: false, h1: false },
          legacy: true,
          legacyMigrated: true,
          updatedAt: new Date().toISOString(),
        },
      }
    );
    migrated += 1;
  }
  return { migrated };
}

export async function findUpcomingForPatient(patientId, { now = new Date() } = {}) {
  const collection = await getAppointmentsCollection();
  const docs = await collection
    .find({
      $and: [
        { $or: [{ patientId }, { userId: patientId }] },
        {
          $or: [
            {
              status: APPOINTMENT_STATUSES.SCHEDULED,
              startTime: { $gte: now },
            },
            {
              isScheduled: true,
              status: { $nin: [APPOINTMENT_STATUSES.CANCELED] },
              $or: [{ startTime: { $gte: now } }, { startTime: null }],
            },
          ],
        },
      ],
    })
    .sort({ startTime: 1 })
    .toArray();

  return docs.map(toAppointmentView);
}

export async function patientHasUpcomingAppointment(patientId) {
  const upcoming = await findUpcomingForPatient(patientId);
  return upcoming.length > 0;
}

export async function listAppointmentsForPatient(patientId) {
  const collection = await getAppointmentsCollection();
  const now = new Date();
  await markCompletedPast(collection, now);

  const docs = await collection
    .find({
      $or: [{ patientId }, { userId: patientId }],
    })
    .sort({ startTime: -1 })
    .toArray();

  const views = docs.map(toAppointmentView);
  const upcoming = views.filter(
    (a) =>
      a.status === APPOINTMENT_STATUSES.SCHEDULED &&
      a.startTime &&
      new Date(a.startTime) >= now
  );
  const history = views.filter(
    (a) =>
      !(
        a.status === APPOINTMENT_STATUSES.SCHEDULED &&
        a.startTime &&
        new Date(a.startTime) >= now
      )
  );
  return { upcoming, history, all: views };
}

export async function markCompletedPast(collection, now = new Date()) {
  await collection.updateMany(
    {
      status: APPOINTMENT_STATUSES.SCHEDULED,
      endTime: { $lt: now },
    },
    {
      $set: {
        status: APPOINTMENT_STATUSES.COMPLETED,
        updatedAt: new Date().toISOString(),
      },
    }
  );
}

export async function getAppointmentById(id) {
  if (!id || !ObjectId.isValid(id)) return null;
  const collection = await getAppointmentsCollection();
  return collection.findOne({ _id: new ObjectId(id) });
}

export async function upsertFromCalendly({
  patientId,
  patientEmail,
  patientName,
  doctorId = null,
  providerName = null,
  calendlyEventUri,
  calendlyInviteeUri,
  calendlyEventUuid,
  startTime,
  endTime,
  status = APPOINTMENT_STATUSES.SCHEDULED,
  meetingUrl = null,
  cancelUrl = null,
  rescheduleUrl = null,
  timezone = null,
  eventTypeName = null,
  rawWebhook = null,
}) {
  const collection = await getAppointmentsCollection();
  const nowIso = new Date().toISOString();
  const setDoc = {
    patientId: patientId || null,
    patientEmail: patientEmail || null,
    patientName: patientName || null,
    doctorId,
    providerName,
    calendlyEventUri: calendlyEventUri || null,
    calendlyInviteeUri: calendlyInviteeUri || null,
    calendlyEventUuid: calendlyEventUuid || null,
    startTime: startTime ? new Date(startTime) : null,
    endTime: endTime ? new Date(endTime) : null,
    status,
    meetingUrl,
    cancelUrl,
    rescheduleUrl,
    timezone,
    eventTypeName,
    isScheduled: status === APPOINTMENT_STATUSES.SCHEDULED,
    updatedAt: nowIso,
  };
  if (rawWebhook) {
    setDoc.rawWebhook = rawWebhook;
  }

  const filter = calendlyInviteeUri
    ? { calendlyInviteeUri }
    : calendlyEventUuid
      ? { calendlyEventUuid }
      : null;

  if (!filter) {
    throw new Error('calendlyInviteeUri or calendlyEventUuid required');
  }

  const result = await collection.updateOne(
    filter,
    {
      $set: setDoc,
      $setOnInsert: {
        createdAt: nowIso,
        remindersSent: { h24: false, h1: false },
      },
    },
    { upsert: true }
  );

  const doc = await collection.findOne(filter);
  return { doc, result };
}

export async function markAppointmentCanceled(filter) {
  const collection = await getAppointmentsCollection();
  const nowIso = new Date().toISOString();
  await collection.updateOne(filter, {
    $set: {
      status: APPOINTMENT_STATUSES.CANCELED,
      isScheduled: false,
      updatedAt: nowIso,
    },
  });
  return collection.findOne(filter);
}

/**
 * Admin list with optional status bucket filter.
 */
export async function listAppointmentsAdmin({
  filter = 'upcoming',
  doctorId = null,
  now = new Date(),
} = {}) {
  const collection = await getAppointmentsCollection();
  await markCompletedPast(collection, now);

  const query = {};
  if (doctorId) query.doctorId = doctorId;

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  switch (filter) {
    case 'today':
      query.status = APPOINTMENT_STATUSES.SCHEDULED;
      query.startTime = { $gte: startOfDay, $lte: endOfDay };
      break;
    case 'upcoming':
      query.status = APPOINTMENT_STATUSES.SCHEDULED;
      query.startTime = { $gte: now };
      break;
    case 'canceled':
      query.status = APPOINTMENT_STATUSES.CANCELED;
      break;
    case 'no_show':
      query.status = APPOINTMENT_STATUSES.NO_SHOW;
      break;
    case 'history':
      query.status = {
        $in: [
          APPOINTMENT_STATUSES.COMPLETED,
          APPOINTMENT_STATUSES.CANCELED,
          APPOINTMENT_STATUSES.NO_SHOW,
        ],
      };
      break;
    case 'all':
    default:
      break;
  }

  const docs = await collection.find(query).sort({ startTime: 1 }).limit(500).toArray();
  return docs.map(toAppointmentView);
}

/**
 * Pull scheduled events from Calendly into the appointments collection.
 * Needed when bookings happen outside the portal or webhooks were not configured.
 */
export async function syncAppointmentsFromCalendly({
  daysBack = 14,
  daysAhead = 90,
} = {}) {
  const { getCalendarConfig } = await import('./calendar-config');
  const {
    listCalendlyScheduledEvents,
    listCalendlyEventInvitees,
    calendlyUuidFromUri,
  } = await import('./calendly');
  const { getUserByEmail } = await import('./users');

  const config = await getCalendarConfig();
  if (!config.apiToken) {
    throw new Error('Calendly API token is not configured (System Settings → Calendar)');
  }

  const now = Date.now();
  const minStartTime = new Date(now - daysBack * 24 * 60 * 60 * 1000);
  const maxStartTime = new Date(now + daysAhead * 24 * 60 * 60 * 1000);

  let events = [];
  for (const status of ['active', 'canceled']) {
    const batch = await listCalendlyScheduledEvents({
      token: config.apiToken,
      minStartTime,
      maxStartTime,
      status,
    });
    events = events.concat(batch);
  }

  let upserted = 0;
  let inviteesSeen = 0;
  const errors = [];

  for (const event of events) {
    const eventUri = event.uri || null;
    if (!eventUri) continue;
    const eventCanceled =
      String(event.status || '').toLowerCase() === 'canceled' ||
      String(event.status || '').toLowerCase() === 'cancelled';

    let invitees = [];
    try {
      invitees = await listCalendlyEventInvitees(eventUri, config.apiToken);
    } catch (err) {
      errors.push(`invitees ${calendlyUuidFromUri(eventUri)}: ${err.message}`);
      continue;
    }

    for (const inv of invitees) {
      inviteesSeen += 1;
      const inviteeCanceled =
        eventCanceled ||
        String(inv.status || '').toLowerCase() === 'canceled' ||
        String(inv.status || '').toLowerCase() === 'cancelled';
      const email = inv.email ? String(inv.email).trim().toLowerCase() : null;
      let patientId = null;
      if (email) {
        try {
          const user = await getUserByEmail(email);
          patientId = user?.userId || null;
        } catch {
          /* ignore lookup failures */
        }
      }

      try {
        await upsertFromCalendly({
          patientId,
          patientEmail: email,
          patientName: inv.name || null,
          providerName: event.name || 'Calendly',
          calendlyEventUri: eventUri,
          calendlyInviteeUri: inv.uri || null,
          calendlyEventUuid: calendlyUuidFromUri(eventUri),
          startTime: event.start_time || null,
          endTime: event.end_time || null,
          status: inviteeCanceled
            ? APPOINTMENT_STATUSES.CANCELED
            : APPOINTMENT_STATUSES.SCHEDULED,
          meetingUrl:
            event.location?.join_url || event.location?.location || null,
          cancelUrl: inv.cancel_url || null,
          rescheduleUrl: inv.reschedule_url || null,
          timezone: inv.timezone || null,
          eventTypeName: event.name || null,
          rawWebhook: { source: 'calendly_admin_sync', event, invitee: inv },
        });
        upserted += 1;
      } catch (err) {
        errors.push(`${email || inv.uri}: ${err.message}`);
      }
    }
  }

  return {
    events: events.length,
    invitees: inviteesSeen,
    upserted,
    errors: errors.slice(0, 10),
  };
}
