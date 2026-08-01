import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getLabResultsStorageConfig,
  saveLabResultsStorageConfig,
  toLabResultsStorageAdminView,
  isSharePointConfigured,
} from '../../../../../lib/lab-results-storage';
import {
  isGoogleDriveConnected,
  hasGoogleDriveScope,
  resolveLabResultsGoogleFolder,
} from '../../../../../lib/google-drive';
import { ensureSharePointFolderPath, isSharePointAvailable } from '../../../../../lib/sharepoint';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getLabResultsStorageConfig();
    const googleConnected = await isGoogleDriveConnected();
    const googleDriveScope = googleConnected ? await hasGoogleDriveScope() : false;
    const sharepointReady = isSharePointConfigured() && (await isSharePointAvailable());

    return NextResponse.json({
      success: true,
      config: toLabResultsStorageAdminView(config),
      availability: {
        sharepoint: sharepointReady,
        googleDrive: googleConnected,
        googleDriveScope,
        needsGoogleReconnect: googleConnected && !googleDriveScope,
      },
    });
  } catch (error) {
    console.error('[lab-results-storage] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load storage settings', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    let config = await saveLabResultsStorageConfig(body || {});

    // Provision root folder when enabling / saving
    if (config.enabled) {
      if (config.provider === 'sharepoint') {
        if (!isSharePointConfigured()) {
          return NextResponse.json(
            {
              error:
                'SharePoint is not configured. Set MS365_CLIENT_ID, SECRET, TENANT_ID, and MS365_SHAREPOINT_SITE_ID.',
            },
            { status: 400 }
          );
        }
        await ensureSharePointFolderPath(config.folderPath);
      } else if (config.provider === 'google_drive') {
        const googleConnected = await isGoogleDriveConnected();
        if (!googleConnected) {
          return NextResponse.json(
            { error: 'Connect Google under Email settings before using Google Drive.' },
            { status: 400 }
          );
        }
        try {
          const folder = await resolveLabResultsGoogleFolder(config);
          if (folder.id && folder.id !== config.googleFolderId) {
            config = await saveLabResultsStorageConfig({
              ...config,
              googleFolderId: folder.id,
              googleFolderName: folder.name || config.googleFolderName,
            });
          }
        } catch (err) {
          return NextResponse.json(
            {
              error:
                err.message ||
                'Google Drive access failed. Reconnect Google under Email settings to grant Drive permission.',
            },
            { status: 400 }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      config: toLabResultsStorageAdminView(config),
    });
  } catch (error) {
    console.error('[lab-results-storage] PUT error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save storage settings' },
      { status: 400 }
    );
  }
}
