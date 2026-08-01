import { ObjectId } from 'mongodb';
import { getSetting, setSetting } from './settings';
import { getCollection } from './mongodb';

export const LAB_RESULTS_STORAGE_KEY = 'lab_results_storage';
export const LAB_RESULTS_COLLECTION = 'labResults';

export const MIME_BY_CATEGORY = {
  images: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'image/gif',
  ],
  videos: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
  text: ['text/plain', 'text/csv', 'text/comma-separated-values'],
  pdfs: ['application/pdf'],
};

export const EXT_BY_CATEGORY = {
  images: ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.gif'],
  videos: ['.mp4', '.webm', '.mov', '.avi'],
  text: ['.txt', '.csv'],
  pdfs: ['.pdf'],
};

export const DEFAULT_LAB_RESULTS_STORAGE = {
  enabled: false,
  provider: 'sharepoint',
  folderPath: 'Lab Results',
  googleFolderId: '',
  googleFolderName: 'Lab Results',
  acceptImages: true,
  acceptVideos: false,
  acceptText: true,
  acceptPdfs: true,
  maxSizeMb: 10,
};

export function parseLabResultsStorage(raw) {
  if (!raw) return { ...DEFAULT_LAB_RESULTS_STORAGE };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const provider =
      parsed.provider === 'google_drive' ? 'google_drive' : 'sharepoint';
    let maxSizeMb = Number(parsed.maxSizeMb);
    if (!Number.isFinite(maxSizeMb) || maxSizeMb <= 0) maxSizeMb = 10;
    if (maxSizeMb > 100) maxSizeMb = 100;

    return {
      enabled: parsed.enabled === true,
      provider,
      folderPath: String(parsed.folderPath || DEFAULT_LAB_RESULTS_STORAGE.folderPath).trim() || 'Lab Results',
      googleFolderId: String(parsed.googleFolderId || '').trim(),
      googleFolderName:
        String(parsed.googleFolderName || DEFAULT_LAB_RESULTS_STORAGE.googleFolderName).trim() ||
        'Lab Results',
      acceptImages: parsed.acceptImages !== false,
      acceptVideos: parsed.acceptVideos === true,
      acceptText: parsed.acceptText !== false,
      acceptPdfs: parsed.acceptPdfs !== false,
      maxSizeMb,
    };
  } catch {
    return { ...DEFAULT_LAB_RESULTS_STORAGE };
  }
}

export async function getLabResultsStorageConfig() {
  const doc = await getSetting(LAB_RESULTS_STORAGE_KEY);
  if (!doc?.value) {
    return { ...DEFAULT_LAB_RESULTS_STORAGE };
  }
  return parseLabResultsStorage(doc.value);
}

export async function saveLabResultsStorageConfig(updates = {}) {
  const existing = await getLabResultsStorageConfig();
  const next = parseLabResultsStorage({
    ...existing,
    ...updates,
  });

  if (!next.acceptImages && !next.acceptVideos && !next.acceptText && !next.acceptPdfs) {
    throw new Error('At least one file type must be accepted');
  }

  if (next.provider === 'sharepoint' && !next.folderPath) {
    throw new Error('SharePoint folder path is required');
  }

  if (next.provider === 'google_drive' && !next.googleFolderName && !next.googleFolderId) {
    throw new Error('Google Drive folder name or id is required');
  }

  const withMeta = {
    ...next,
    updatedAt: new Date().toISOString(),
  };
  await setSetting(LAB_RESULTS_STORAGE_KEY, JSON.stringify(withMeta));
  return withMeta;
}

/** Safe for admin GET (no secrets). */
export function toLabResultsStorageAdminView(config) {
  return {
    enabled: config.enabled,
    provider: config.provider,
    folderPath: config.folderPath,
    googleFolderId: config.googleFolderId,
    googleFolderName: config.googleFolderName,
    acceptImages: config.acceptImages,
    acceptVideos: config.acceptVideos,
    acceptText: config.acceptText,
    acceptPdfs: config.acceptPdfs,
    maxSizeMb: config.maxSizeMb,
    updatedAt: config.updatedAt || null,
  };
}

/** Public view for patients (no folder ids beyond what's needed for messaging). */
export function toLabResultsStoragePublicView(config) {
  return {
    enabled: Boolean(config.enabled),
    acceptImages: Boolean(config.acceptImages),
    acceptVideos: Boolean(config.acceptVideos),
    acceptText: Boolean(config.acceptText),
    acceptPdfs: Boolean(config.acceptPdfs),
    maxSizeMb: config.maxSizeMb || 10,
    accept: buildAcceptAttribute(config),
    allowedLabels: buildAllowedLabels(config),
  };
}

export function buildAllowedLabels(config) {
  const labels = [];
  if (config.acceptImages) labels.push('Images');
  if (config.acceptVideos) labels.push('Videos');
  if (config.acceptText) labels.push('Text');
  if (config.acceptPdfs) labels.push('PDFs');
  return labels;
}

export function buildAcceptAttribute(config) {
  const parts = [];
  if (config.acceptImages) parts.push(...EXT_BY_CATEGORY.images, 'image/*');
  if (config.acceptVideos) parts.push(...EXT_BY_CATEGORY.videos, 'video/*');
  if (config.acceptText) parts.push(...EXT_BY_CATEGORY.text, 'text/plain', 'text/csv');
  if (config.acceptPdfs) parts.push(...EXT_BY_CATEGORY.pdfs, 'application/pdf');
  return parts.join(',');
}

export function getAllowedMimes(config) {
  const mimes = [];
  if (config.acceptImages) mimes.push(...MIME_BY_CATEGORY.images);
  if (config.acceptVideos) mimes.push(...MIME_BY_CATEGORY.videos);
  if (config.acceptText) mimes.push(...MIME_BY_CATEGORY.text);
  if (config.acceptPdfs) mimes.push(...MIME_BY_CATEGORY.pdfs);
  return mimes;
}

export function getAllowedExtensions(config) {
  const exts = [];
  if (config.acceptImages) exts.push(...EXT_BY_CATEGORY.images);
  if (config.acceptVideos) exts.push(...EXT_BY_CATEGORY.videos);
  if (config.acceptText) exts.push(...EXT_BY_CATEGORY.text);
  if (config.acceptPdfs) exts.push(...EXT_BY_CATEGORY.pdfs);
  return exts;
}

function fileExtension(fileName) {
  const i = String(fileName || '').lastIndexOf('.');
  if (i < 0) return '';
  return String(fileName).slice(i).toLowerCase();
}

/**
 * Validate file against storage config.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateLabResultFile(file, config) {
  if (!config?.enabled) {
    return { ok: false, error: 'Lab result uploads are not enabled' };
  }
  if (!file) {
    return { ok: false, error: 'No file provided' };
  }

  const maxBytes = (config.maxSizeMb || 10) * 1024 * 1024;
  const size = Number(file.size) || 0;
  if (size <= 0) {
    return { ok: false, error: 'File is empty' };
  }
  if (size > maxBytes) {
    return {
      ok: false,
      error: `File exceeds maximum size of ${config.maxSizeMb} MB`,
    };
  }

  const mime = String(file.type || '').toLowerCase();
  const ext = fileExtension(file.name);
  const allowedMimes = getAllowedMimes(config);
  const allowedExts = getAllowedExtensions(config);

  const mimeOk = mime && allowedMimes.includes(mime);
  const extOk = ext && allowedExts.includes(ext);

  if (!mimeOk && !extOk) {
    return {
      ok: false,
      error: `File type not allowed. Accepted: ${buildAllowedLabels(config).join(', ') || 'none'}`,
    };
  }

  return { ok: true };
}

/** Sanitize patient folder name for SharePoint / Drive. */
export function patientFolderName({ email, userId }) {
  if (email) {
    const slug = String(email)
      .trim()
      .toLowerCase()
      .replace(/@/g, '_at_')
      .replace(/[^a-z0-9._-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^[._-]+|[._-]+$/g, '');
    if (slug) return slug.slice(0, 120);
  }
  const id = String(userId || 'patient')
    .replace(/\|/g, '_')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(0, 120);
  return id || 'patient';
}

export function safeUploadFileName(originalName) {
  const base = String(originalName || 'upload')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 180);
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  return `${ts}-${base}`;
}

let indexesEnsured = false;

export async function getLabResultsCollection() {
  const collection = await getCollection(LAB_RESULTS_COLLECTION);
  if (!indexesEnsured) {
    indexesEnsured = true;
    collection.createIndex({ patientId: 1, createdAt: -1 }).catch(() => {});
  }
  return collection;
}

export function toLabResultView(doc) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || String(doc._id),
    patientId: doc.patientId,
    patientEmail: doc.patientEmail || null,
    fileName: doc.fileName,
    originalName: doc.originalName || doc.fileName,
    mimeType: doc.mimeType,
    size: doc.size,
    provider: doc.provider,
    remoteId: doc.remoteId || null,
    remotePath: doc.remotePath || null,
    webUrl: doc.webUrl || null,
    createdAt: doc.createdAt || null,
  };
}

export async function listLabResultsForPatient(patientId) {
  const collection = await getLabResultsCollection();
  const docs = await collection
    .find({ patientId })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
  return docs.map(toLabResultView);
}

export async function insertLabResultMeta(meta) {
  const collection = await getLabResultsCollection();
  const doc = {
    ...meta,
    createdAt: new Date().toISOString(),
  };
  const result = await collection.insertOne(doc);
  return toLabResultView({ ...doc, _id: result.insertedId });
}

export async function getLabResultById(id) {
  if (!id || !ObjectId.isValid(id)) return null;
  const collection = await getLabResultsCollection();
  return collection.findOne({ _id: new ObjectId(id) });
}

export async function deleteLabResultMeta(id) {
  if (!id || !ObjectId.isValid(id)) return false;
  const collection = await getLabResultsCollection();
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}

/** Whether SharePoint app credentials + site are configured. */
export function isSharePointConfigured() {
  return Boolean(
    (process.env.MS365_CLIENT_ID || process.env.MICROSOFT_CLIENT_ID) &&
      (process.env.MS365_CLIENT_SECRET || process.env.MICROSOFT_CLIENT_SECRET) &&
      (process.env.MS365_TENANT_ID || process.env.MICROSOFT_TENANT_ID) &&
      process.env.MS365_SHAREPOINT_SITE_ID
  );
}
