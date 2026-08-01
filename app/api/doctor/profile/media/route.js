import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import { hasAnyRole, rolesFromAuth0User, normalizeRoles } from '../../../../../lib/roles';
import { getUserById, upsertUserOnLogin } from '../../../../../lib/users';
import { saveDoctorProfile, normalizeDoctorProfile } from '../../../../../lib/doctor-profile';

export const dynamic = 'force-dynamic';

function sessionRoles(user) {
  return normalizeRoles(user?.roles || user?.groups || rolesFromAuth0User(user));
}

/**
 * POST /api/doctor/profile/media
 * multipart: file, kind=photo|gallery
 */
export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!hasAnyRole(sessionRoles(session.user), ['Doctor'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await upsertUserOnLogin(session.user);
    const formData = await request.formData();
    const file = formData.get('file') || formData.get('image');
    const kind = String(formData.get('kind') || 'photo').trim().toLowerCase();

    if (!file || typeof file === 'string' || !file.size) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be under 8MB' }, { status: 400 });
    }

    const ext = path.extname(file.name || '') || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext.toLowerCase())
      ? ext.toLowerCase()
      : '.jpg';
    const filename = `doctor-${Date.now()}${safeExt}`;
    const dir = path.join(process.cwd(), 'public', 'images', 'doctors');
    await mkdir(dir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, filename), buffer);
    const url = `/images/doctors/${filename}`;

    const doc = await getUserById(session.user.sub);
    const existing = normalizeDoctorProfile(doc?.profile, {
      displayNameFallback: doc?.name || '',
    });

    let profile;
    if (kind === 'gallery') {
      const caption = String(formData.get('caption') || '').trim();
      profile = await saveDoctorProfile(session.user.sub, {
        gallery: [...existing.gallery, { url, caption }],
      });
    } else {
      profile = await saveDoctorProfile(session.user.sub, { photoUrl: url });
    }

    return NextResponse.json({ success: true, url, profile });
  } catch (error) {
    console.error('[doctor/profile/media] POST', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload image' },
      { status: 500 }
    );
  }
}
