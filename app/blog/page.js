import { redirect } from 'next/navigation';
import { getPublicBlogPosts } from '../../lib/get-public-blog-posts';
import { isFeatureEnabled } from '../../lib/feature-flags';
import BlogPageClient from './BlogPageClient';

export const dynamic = 'force-dynamic';

export default async function BlogPage() {
  if (!(await isFeatureEnabled('blog'))) redirect('/');
  const initialPosts = await getPublicBlogPosts();
  return <BlogPageClient initialPosts={initialPosts} />;
}
