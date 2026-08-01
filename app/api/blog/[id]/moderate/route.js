import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { getDatabase } from '../../../../../lib/mongodb';
import { resolveBlogPostObjectId } from '../../../../../lib/blog-resolve';
import { BLOG_STATUS } from '../../../../../lib/blog-status';
import { hasAdminRole } from '../../../../../lib/api-auth';

export const dynamic = 'force-dynamic';

/**
 * POST /api/blog/[id]/moderate
 * Body: { action: 'approve' | 'reject' }
 * Admin only — approve publishes a Doctor submission; reject hides it.
 */
export async function POST(request, { params }) {
  try {
    const session = await getSession();
    if (!session?.user || !hasAdminRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized. Admin required.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').toLowerCase();
    if (action !== 'approve' && action !== 'reject') {
      return NextResponse.json(
        { error: 'action must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    const { id: segment } = await params;
    const db = await getDatabase();
    const postId = await resolveBlogPostObjectId(db, segment);
    if (!postId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const now = new Date();
    const update =
      action === 'approve'
        ? {
            status: BLOG_STATUS.PUBLISHED,
            publishedAt: now,
            moderatedAt: now,
            moderatedBy: session.user.sub,
            updatedAt: now,
          }
        : {
            status: BLOG_STATUS.REJECTED,
            publishedAt: null,
            moderatedAt: now,
            moderatedBy: session.user.sub,
            updatedAt: now,
          };

    const result = await db.collection('blogPosts').updateOne({ _id: postId }, { $set: update });
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, status: update.status });
  } catch (error) {
    console.error('Blog moderate error:', error);
    return NextResponse.json({ error: 'Failed to moderate post' }, { status: 500 });
  }
}
