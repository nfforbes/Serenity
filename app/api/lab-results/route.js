import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../lib/feature-flags';
import { getApiSession } from '../../../lib/api-auth';
import {
  getLabResultsStorageConfig,
  toLabResultsStoragePublicView,
  validateLabResultFile,
  patientFolderName,
  safeUploadFileName,
  listLabResultsForPatient,
  insertLabResultMeta,
  saveLabResultsStorageConfig,
} from '../../../lib/lab-results-storage';
import { uploadToSharePointFolder } from '../../../lib/sharepoint';
import {
  resolveLabResultsGoogleFolder,
  ensurePatientGoogleFolder,
  uploadToGoogleDrive,
} from '../../../lib/google-drive';

export const dynamic = 'force-dynamic';

/**
 * GET /api/lab-results — public config + patient's uploads
 */
export async function GET(request) {
  const disabled = await featureDisabledResponse('labResults');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getLabResultsStorageConfig();
    const files = await listLabResultsForPatient(session.user.sub);

    return NextResponse.json({
      success: true,
      storage: toLabResultsStoragePublicView(config),
      files,
    });
  } catch (error) {
    console.error('[lab-results] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load lab results', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lab-results — multipart form field "file"
 */
export async function POST(request) {
  const disabled = await featureDisabledResponse('labResults');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getLabResultsStorageConfig();
    if (!config.enabled) {
      return NextResponse.json(
        { error: 'Lab result uploads are not available yet.' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const validation = validateLabResultFile(file, config);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length > (config.maxSizeMb || 10) * 1024 * 1024) {
      return NextResponse.json(
        { error: `File exceeds maximum size of ${config.maxSizeMb} MB` },
        { status: 400 }
      );
    }

    const patientFolder = patientFolderName({
      email: session.user.email,
      userId: session.user.sub,
    });
    const uploadName = safeUploadFileName(file.name);
    const mimeType = file.type || 'application/octet-stream';

    let remote = null;
    let remotePath = null;

    if (config.provider === 'sharepoint') {
      const folderPath = `${config.folderPath}/${patientFolder}`;
      remote = await uploadToSharePointFolder({
        folderPath,
        fileName: uploadName,
        buffer,
        contentType: mimeType,
      });
      remotePath = remote.remotePath;
    } else if (config.provider === 'google_drive') {
      let root = await resolveLabResultsGoogleFolder(config);
      if (root.id && root.id !== config.googleFolderId) {
        await saveLabResultsStorageConfig({
          ...config,
          googleFolderId: root.id,
          googleFolderName: root.name || config.googleFolderName,
        });
      }
      const patientDir = await ensurePatientGoogleFolder(root.id, patientFolder);
      remote = await uploadToGoogleDrive({
        parentFolderId: patientDir.id,
        fileName: uploadName,
        buffer,
        mimeType,
      });
      remotePath = `${config.googleFolderName || 'Lab Results'}/${patientFolder}/${uploadName}`;
    } else {
      return NextResponse.json({ error: 'Unknown storage provider' }, { status: 500 });
    }

    const meta = await insertLabResultMeta({
      patientId: session.user.sub,
      patientEmail: session.user.email || null,
      patientName: session.user.name || null,
      fileName: uploadName,
      originalName: file.name,
      mimeType,
      size: buffer.length,
      provider: config.provider,
      remoteId: remote.id,
      remotePath,
      webUrl: remote.webUrl || null,
    });

    return NextResponse.json({
      success: true,
      file: meta,
    });
  } catch (error) {
    console.error('[lab-results] POST error:', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to upload lab result',
        details: error.message,
      },
      { status: 500 }
    );
  }
}
