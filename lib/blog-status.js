/**
 * Blog moderation status helpers.
 * Legacy posts without `status` are treated as published.
 */

export const BLOG_STATUS = {
  PUBLISHED: 'published',
  PENDING: 'pending',
  REJECTED: 'rejected',
};

/** Mongo filter for posts visible on the public blog. */
export function publishedBlogFilter() {
  return {
    $or: [
      { status: BLOG_STATUS.PUBLISHED },
      { status: { $exists: false } },
      { status: null },
      { status: '' },
    ],
  };
}

export function isPublishedBlogPost(post) {
  if (!post) return false;
  const status = post.status;
  return !status || status === BLOG_STATUS.PUBLISHED;
}

export function normalizeBlogStatus(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (value === BLOG_STATUS.PENDING) return BLOG_STATUS.PENDING;
  if (value === BLOG_STATUS.REJECTED) return BLOG_STATUS.REJECTED;
  return BLOG_STATUS.PUBLISHED;
}
