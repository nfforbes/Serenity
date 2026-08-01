import { Client } from '@microsoft/microsoft-graph-client';
import { ConfidentialClientApplication } from '@azure/msal-node';

let cca = null;

function getMsalApp() {
  if (cca) return cca;
  const clientId = process.env.MS365_CLIENT_ID || process.env.MICROSOFT_CLIENT_ID;
  const clientSecret =
    process.env.MS365_CLIENT_SECRET || process.env.MICROSOFT_CLIENT_SECRET;
  const tenantId = process.env.MS365_TENANT_ID || process.env.MICROSOFT_TENANT_ID;
  if (!clientId || !clientSecret || !tenantId) {
    throw new Error(
      'SharePoint is not configured. Set MS365_CLIENT_ID, MS365_CLIENT_SECRET, MS365_TENANT_ID.'
    );
  }
  cca = new ConfidentialClientApplication({
    auth: {
      clientId,
      clientSecret,
      authority: `https://login.microsoftonline.com/${tenantId}`,
    },
  });
  return cca;
}

export function getSharePointSiteId() {
  return process.env.MS365_SHAREPOINT_SITE_ID || null;
}

export async function getSharePointAccessToken() {
  const app = getMsalApp();
  const response = await app.acquireTokenByClientCredential({
    scopes: ['https://graph.microsoft.com/.default'],
  });
  if (!response?.accessToken) {
    throw new Error('Failed to acquire SharePoint access token');
  }
  return response.accessToken;
}

export async function getGraphClient() {
  const accessToken = await getSharePointAccessToken();
  return Client.init({
    authProvider: (done) => done(null, accessToken),
  });
}

function normalizeFolderPath(path) {
  return String(path || '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\\/g, '/')
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean)
    .join('/');
}

/**
 * Ensure each segment of a path exists under the site drive root.
 * @returns {Promise<string>} normalized path
 */
export async function ensureSharePointFolderPath(folderPath) {
  const siteId = getSharePointSiteId();
  if (!siteId) {
    throw new Error('MS365_SHAREPOINT_SITE_ID is not set');
  }

  const path = normalizeFolderPath(folderPath);
  if (!path) {
    throw new Error('Folder path is required');
  }

  const client = await getGraphClient();
  const segments = path.split('/');
  let current = '';

  for (const segment of segments) {
    const parentPath = current;
    current = current ? `${current}/${segment}` : segment;

    try {
      await client.api(`/sites/${siteId}/drive/root:/${current}`).get();
    } catch {
      const parentApi = parentPath
        ? `/sites/${siteId}/drive/root:/${parentPath}:/children`
        : `/sites/${siteId}/drive/root/children`;
      try {
        await client.api(parentApi).post({
          name: segment,
          folder: {},
          '@microsoft.graph.conflictBehavior': 'fail',
        });
      } catch (createErr) {
        // Race / already exists
        try {
          await client.api(`/sites/${siteId}/drive/root:/${current}`).get();
        } catch {
          throw new Error(
            `Could not create SharePoint folder "${current}": ${createErr.message}`
          );
        }
      }
    }
  }

  return path;
}

/**
 * Upload a file under folderPath/fileName
 * @returns {{ id, name, webUrl, size, remotePath }}
 */
export async function uploadToSharePointFolder({
  folderPath,
  fileName,
  buffer,
  contentType = 'application/octet-stream',
}) {
  const siteId = getSharePointSiteId();
  if (!siteId) {
    throw new Error('MS365_SHAREPOINT_SITE_ID is not set');
  }

  const path = await ensureSharePointFolderPath(folderPath);
  const client = await getGraphClient();
  const remotePath = `${path}/${fileName}`;

  const uploadResponse = await client
    .api(`/sites/${siteId}/drive/root:/${remotePath}:/content`)
    .header('Content-Type', contentType)
    .put(buffer);

  return {
    id: uploadResponse.id,
    name: uploadResponse.name,
    webUrl: uploadResponse.webUrl || null,
    size: uploadResponse.size || buffer.length,
    remotePath,
  };
}

export async function isSharePointAvailable() {
  try {
    if (!getSharePointSiteId()) return false;
    getMsalApp();
    return true;
  } catch {
    return false;
  }
}
