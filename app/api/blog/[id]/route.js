import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { getSession } from '@auth0/nextjs-auth0';
import { getDatabase } from '../../../../lib/mongodb';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { parseVideosJsonFromForm, sanitizeStoredVideos } from '../../../../lib/blog-videos';
import { resolveBlogPostObjectId } from '../../../../lib/blog-resolve';
import { allocateUniqueSlug } from '../../../../lib/blog-slug';
import { BLOG_STATUS, isPublishedBlogPost } from '../../../../lib/blog-status';
import { hasAdminOrDoctorRole, hasAdminRole } from '../../../../lib/api-auth';
import { ensureSerenitiSpelling } from '../../../../lib/brand';

function parsePostKind(formData) {
  const raw = String(formData.get('postKind') || '').trim().toLowerCase();
  return raw === 'video' ? 'video' : 'article';
}

export async function GET(request, { params }) {
  const disabled = await featureDisabledResponse('blog');
  if (disabled) return disabled;
  try {
    const { id: segment } = await params;
    const db = await getDatabase();
    const postId = await resolveBlogPostObjectId(db, segment);
    if (!postId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    const post = await db.collection('blogPosts').findOne({ _id: postId });
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (!isPublishedBlogPost(post)) {
      const session = await getSession();
      const canManage =
        session?.user &&
        (hasAdminOrDoctorRole(session.user) || session.user.sub === post.authorId);
      if (!canManage) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error('Blog GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch post' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const disabled = await featureDisabledResponse('blog');
  if (disabled) return disabled;
  try {
    const session = await getSession();
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized. Doctor or Admin required.' }, { status: 403 });
    }

    const { id: segment } = await params;
    const formData = await request.formData();
    const title = ensureSerenitiSpelling(formData.get('title'));
    const content = ensureSerenitiSpelling(formData.get('content'));
    const imageFile = formData.get('image');
    const postKind = parsePostKind(formData);
    const parsedVideos = sanitizeStoredVideos(parseVideosJsonFromForm(formData));
    const videos = postKind === 'article' ? [] : parsedVideos;

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }
    if (postKind === 'video' && videos.length === 0) {
      return NextResponse.json(
        { error: 'Video blogs require at least one valid YouTube URL.' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const postId = await resolveBlogPostObjectId(db, segment);
    if (!postId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const existing = await db.collection('blogPosts').findOne({ _id: postId });
    const isAdmin = hasAdminRole(session.user);
    const now = new Date();
    const update = {
      title,
      content,
      updatedAt: now,
      postKind,
      videos,
      videoUrl: videos[0]?.url ?? null,
    };

    // Doctor edits need re-approval; Admin edits stay/become published
    if (isAdmin) {
      update.status = BLOG_STATUS.PUBLISHED;
      if (!existing?.publishedAt) update.publishedAt = now;
    } else {
      update.status = BLOG_STATUS.PENDING;
      update.publishedAt = null;
    }

    let assignedSlug = null;
    if (existing && !existing.slug) {
      assignedSlug = await allocateUniqueSlug(db.collection('blogPosts'), title, postId);
      update.slug = assignedSlug;
    }

    if (imageFile && imageFile.size > 0) {
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const ext = path.extname(imageFile.name) || '.jpg';
      const filename = `blog-${Date.now()}${ext}`;
      const blogDir = path.join(process.cwd(), 'public', 'images', 'blog');
      await mkdir(blogDir, { recursive: true });
      const filepath = path.join(blogDir, filename);
      await writeFile(filepath, buffer);
      update.imageUrl = `/images/blog/${filename}`;
    }

    const result = await db.collection('blogPosts').updateOne({ _id: postId }, { $set: update });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    const publicSlug = assignedSlug || existing?.slug || null;
    return NextResponse.json({
      success: true,
      slug: publicSlug,
      status: update.status,
    });
  } catch (error) {
    console.error('Blog PUT error:', error);
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const disabled = await featureDisabledResponse('blog');
  if (disabled) return disabled;
  try {
    const session = await getSession();
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized. Doctor or Admin required.' }, { status: 403 });
    }

    const { id: segment } = await params;
    const db = await getDatabase();
    const postId = await resolveBlogPostObjectId(db, segment);
    if (!postId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    const result = await db.collection('blogPosts').deleteOne({ _id: postId });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Blog DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
