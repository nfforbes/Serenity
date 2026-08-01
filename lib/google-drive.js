import { google } from 'googleapis';
import {
  getOauth2Client,
  getGoogleTokens,
  getValidGoogleAccessToken,
} from './google-mail';

export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/userinfo.email',
  GOOGLE_DRIVE_SCOPE,
];

async function getAuthedDriveClient() {
  const accessToken = await getValidGoogleAccessToken();
  if (!accessToken) {
    throw new Error('Google account not connected. Connect Google under Email settings.');
  }
  const client = await getOauth2Client();
  if (!client) throw new Error('Google configuration missing');
  client.setCredentials({ access_token: accessToken });
  return google.drive({ version: 'v3', auth: client });
}

/**
 * True if Google is connected (has refresh token). Drive scope is granted on reconnect.
 */
export async function isGoogleDriveConnected() {
  const tokens = await getGoogleTokens();
  return Boolean(tokens?.refresh_token);
}

/**
 * Heuristic: after reconnect with drive.file, tokens may include scope string.
 * If missing, UI still prompts reconnect when Drive ops fail with 403.
 */
export async function hasGoogleDriveScope() {
  const tokens = await getGoogleTokens();
  if (!tokens?.refresh_token) return false;
  const scope = String(tokens.scope || tokens.scopes || '');
  if (!scope) return false;
  return scope.includes('drive.file') || scope.includes('auth/drive');
}

/**
 * Find a folder by name under parentId (default: 'root'), or create it.
 */
export async function ensureGoogleDriveFolder({ name, parentId = 'root' }) {
  const drive = await getAuthedDriveClient();
  const safeName = String(name || 'Lab Results').trim() || 'Lab Results';
  const parent = parentId || 'root';

  const q = [
    `name='${safeName.replace(/'/g, "\\'")}'`,
    `mimeType='application/vnd.google-apps.folder'`,
    `'${parent}' in parents`,
    'trashed=false',
  ].join(' and ');

  const listed = await drive.files.list({
    q,
    fields: 'files(id, name, webViewLink)',
    spaces: 'drive',
    pageSize: 5,
  });

  if (listed.data.files?.length) {
    const folder = listed.data.files[0];
    return {
      id: folder.id,
      name: folder.name,
      webUrl: folder.webViewLink || null,
    };
  }

  const created = await drive.files.create({
    requestBody: {
      name: safeName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parent],
    },
    fields: 'id, name, webViewLink',
  });

  return {
    id: created.data.id,
    name: created.data.name,
    webUrl: created.data.webViewLink || null,
  };
}

/**
 * Resolve configured Google folder: by id if set, else create/find by name under root.
 */
export async function resolveLabResultsGoogleFolder(config) {
  if (config.googleFolderId) {
    return {
      id: config.googleFolderId,
      name: config.googleFolderName || 'Lab Results',
      webUrl: null,
    };
  }
  return ensureGoogleDriveFolder({
    name: config.googleFolderName || 'Lab Results',
    parentId: 'root',
  });
}

/**
 * Ensure patient subfolder under parent folder id.
 */
export async function ensurePatientGoogleFolder(parentFolderId, patientFolder) {
  return ensureGoogleDriveFolder({
    name: patientFolder,
    parentId: parentFolderId,
  });
}

/**
 * Upload a buffer to Google Drive under parentFolderId.
 */
export async function uploadToGoogleDrive({
  parentFolderId,
  fileName,
  buffer,
  mimeType = 'application/octet-stream',
}) {
  const drive = await getAuthedDriveClient();
  const { Readable } = await import('stream');
  const stream = Readable.from(Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer));

  const created = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [parentFolderId],
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: 'id, name, webViewLink, size, mimeType',
  });

  return {
    id: created.data.id,
    name: created.data.name,
    webUrl: created.data.webViewLink || null,
    size: Number(created.data.size) || buffer.length,
    mimeType: created.data.mimeType || mimeType,
  };
}
