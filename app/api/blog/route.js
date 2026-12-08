import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { featureDisabledResponse } from '../../../lib/feature-flags';
import { getDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { parseVideosJsonFromForm, sanitizeStoredVideos } from '../../../lib/blog-videos';
import { allocateUniqueSlug } from '../../../lib/blog-slug';
import { BLOG_STATUS, publishedBlogFilter } from '../../../lib/blog-status';
import { hasAdminOrDoctorRole, hasAdminRole } from '../../../lib/api-auth';
import { rolesFromAuth0User, normalizeRoles } from '../../../lib/roles';
import { ensureSerenitiSpelling } from '../../../lib/brand';

function parsePostKind(formData) {
  const raw = String(formData.get('postKind') || '').trim().toLowerCase();
  return raw === 'video' ? 'video' : 'article';
}

function sessionUserRoles(session) {
  const user = session?.user;
  if (!user) return [];
  return normalizeRoles(user.roles || user.groups || rolesFromAuth0User(user));
}

export async function GET(request) {
  const disabled = await featureDisabledResponse('blog');
  if (disabled) return disabled;
  try {
    const db = await getDatabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const manage = searchParams.get('manage') === '1';

    if (id) {
      const post = await db.collection('blogPosts').findOne({ _id: new ObjectId(id) });
      if (!post) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
      return NextResponse.json(post);
    }

    if (manage) {
      const session = await getSession();
      if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
      const posts = await db
        .collection('blogPosts')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
      return NextResponse.json(posts);
    }

    const posts = await db
      .collection('blogPosts')
      .find(publishedBlogFilter())
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(posts);
  } catch (error) {
    console.error('Blog GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch blog posts' }, { status: 500 });
  }
}

export async function POST(request) {
  const disabled = await featureDisabledResponse('blog');
  if (disabled) return disabled;
  try {
    const session = await getSession();
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized. Doctor or Admin required.' }, { status: 403 });
    }

    const formData = await request.formData();
    const title = ensureSerenitiSpelling(formData.get('title'));
    const content = ensureSerenitiSpelling(formData.get('content'));
    const imageFile = formData.get('image');
    const postKind = parsePostKind(formData);
    const videos = sanitizeStoredVideos(parseVideosJsonFromForm(formData));

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }
    if (postKind === 'video' && videos.length === 0) {
      return NextResponse.json(
        { error: 'Video blogs require at least one valid YouTube URL.' },
        { status: 400 }
      );
    }

    let imageUrl = null;
    if (imageFile && imageFile.size > 0) {
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const ext = path.extname(imageFile.name) || '.jpg';
      const filename = `blog-${Date.now()}${ext}`;
      const blogDir = path.join(process.cwd(), 'public', 'images', 'blog');
      await mkdir(blogDir, { recursive: true });
      const filepath = path.join(blogDir, filename);
      await writeFile(filepath, buffer);
      imageUrl = `/images/blog/${filename}`;
    }

    const isAdmin = hasAdminRole(session.user);
    const now = new Date();
    const status = isAdmin ? BLOG_STATUS.PUBLISHED : BLOG_STATUS.PENDING;

    const db = await getDatabase();
    const coll = db.collection('blogPosts');
    const slug = await allocateUniqueSlug(coll, title);
    const doc = {
      title,
      content,
      imageUrl,
      postKind,
      videos,
      videoUrl: videos[0]?.url ?? null,
      slug,
      authorId: session.user.sub,
      authorName: session.user.name || (isAdmin ? 'Admin' : 'Doctor'),
      authorRoles: sessionUserRoles(session),
      status,
      publishedAt: isAdmin ? now : null,
      createdAt: now,
      updatedAt: now,
      comments: [],
    };

    const result = await coll.insertOne(doc);
    return NextResponse.json({
      success: true,
      id: result.insertedId.toString(),
      slug,
      status,
    });
  } catch (error) {
    console.error('Blog POST error:', error);
    return NextResponse.json({ error: 'Failed to create blog post' }, { status: 500 });
  }
}
