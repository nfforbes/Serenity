'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@auth0/nextjs-auth0/client';
import Script from 'next/script';
import SEO from '../../../components/SEO';
import PublicTopMenu from '../../../components/PublicTopMenu';
import { useRequireFeature } from '../../../hooks/useFeatureFlags';
import { getYouTubeEmbedUrl, getYouTubeVideoId } from '../../../lib/business';
import { normalizePostVideos, isVideoBlogPost } from '../../../lib/blog-videos';
import { toIsoDateString } from '../../../lib/seo-helpers';
import { getPublicBlogPath, getPublicBlogCanonicalUrl } from '../../../lib/blog-url';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Paper,
  CircularProgress,
  IconButton,
  Alert,
} from '@mui/material';
import { Delete, Login } from '@mui/icons-material';

/** @param {{ initialPost?: object, relatedPosts?: Array<{ _id: string, title: string, slug?: string | null }> }} props */
export default function BlogPostPageClient({ initialPost, relatedPosts = [] }) {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  useRequireFeature('blog', '/');
  const [post, setPost] = useState(initialPost ?? null);
  const [loading, setLoading] = useState(!initialPost);
  const [commentName, setCommentName] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const segment = params?.slug;

  const isDoctorOrAdmin = user && (
    (user.groups && (user.groups.includes('Admin') || user.groups.includes('Doctor'))) ||
    (user['https://lukariagroup.com/roles'] && (
      user['https://lukariagroup.com/roles'].includes('Admin') ||
      user['https://lukariagroup.com/roles'].includes('Doctor')
    ))
  );

  useEffect(() => {
    if (initialPost) return;
    if (!segment) return;
    fetch(`/api/blog/${encodeURIComponent(segment)}`)
      .then((res) => res.json())
      .then((data) => {
        setPost(data.error ? null : data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [segment, initialPost]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!commentName.trim() || !commentContent.trim() || !post?._id) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/blog/${post._id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName: commentName.trim(), content: commentContent.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post comment');
      setPost((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), { ...data.comment, id: data.comment.id }],
      }));
      setCommentName('');
      setCommentContent('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!post?._id) return;
    if (!confirm('Remove this comment?')) return;
    try {
      const res = await fetch(`/api/blog/${post._id}/comments?commentId=${commentId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to remove comment');
      setPost((prev) => ({
        ...prev,
        comments: (prev.comments || []).filter((c) => c.id !== commentId),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePost = async () => {
    if (!post?._id) return;
    if (!confirm('Delete this blog post? This action cannot be undone.')) return;
    try {
      const res = await fetch(`/api/blog/${post._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete post');
      router.push('/blog');
    } catch (err) {
      setError(err.message || 'Failed to delete post');
    }
  };

  if (loading || !post) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress sx={{ color: '#5B9BB5' }} />
      </Box>
    );
  }

  const postVideos = normalizePostVideos(post);
  const isVideoBlog = isVideoBlogPost(post);
  const canonicalUrl = getPublicBlogCanonicalUrl(post);
  const blogPath = getPublicBlogPath(post);

  const blogPostingJson = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#blogPosting`,
    headline: post.title,
    description: post.content?.slice(0, 160),
    url: canonicalUrl,
    inLanguage: 'en-JM',
    articleSection: isVideoBlog ? 'Video blog' : 'Articles',
    datePublished: toIsoDateString(post.createdAt),
    dateModified: toIsoDateString(post.updatedAt || post.createdAt),
    author: {
      '@type': 'Person',
      name: post.authorName || 'Doctor',
      ...(post.authorName && /kadria fairclough/i.test(post.authorName)
        ? { url: 'https://www.lukariagroup.com/about' }
        : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: 'Serenitì by LuKaria',
      url: 'https://www.lukariagroup.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.lukariagroup.com/images/Lukaria_logo.webp',
      },
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': 'https://www.lukariagroup.com/#website',
      name: 'Serenitì by LuKaria',
      url: 'https://www.lukariagroup.com',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    ...((post.imageUrl || (isVideoBlog && postVideos[0]?.url)) && {
      image: {
        '@type': 'ImageObject',
        url: post.imageUrl
          ? `https://www.lukariagroup.com${post.imageUrl}`
          : `https://img.youtube.com/vi/${getYouTubeVideoId(postVideos[0].url)}/mqdefault.jpg`,
      },
    }),
    ...(postVideos.length > 0 && {
      associatedMedia: postVideos.map((v) => ({
        '@type': 'VideoObject',
        name: v.title || post.title,
        embedUrl: getYouTubeEmbedUrl(v.url),
        ...(getYouTubeVideoId(v.url) && {
          thumbnailUrl: `https://img.youtube.com/vi/${getYouTubeVideoId(v.url)}/mqdefault.jpg`,
        }),
      })),
    }),
  };

  const breadcrumbJson = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.lukariagroup.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: 'https://www.lukariagroup.com/blog',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`} />
      )}
      <SEO
        title={`${post.title} | Blog | Serenitì by LuKaria`}
        description={post.content?.slice(0, 160) || 'Blog post from Serenitì by LuKaria'}
        canonical={canonicalUrl}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingJson) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJson) }}
      />
      <PublicTopMenu currentPath="/blog" />

      <Box
        sx={{
          position: 'fixed',
          top: 48,
          left: 0,
          right: 0,
          height: 64,
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          zIndex: 1000,
          borderBottom: '1px solid rgba(91, 155, 181, 0.2)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box component="img" src="/images/Lukaria_logo_small.webp" alt="Lukaria Logo" sx={{ width: 48, height: 48, objectFit: 'contain', display: { xs: 'none', sm: 'block' } }} />
          <Typography variant="h5" component="span" className="Serenity_logo">Serenitì</Typography>
          <Typography variant="body1" component="span" className="serenity_post_script">by LuKaria</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {!user ? (
            <Box
              onClick={() => (window.location.href = '/api/auth/login')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#5B9BB5',
                color: '#ffffff',
                borderRadius: 1,
                cursor: 'pointer',
                textTransform: 'none',
                minWidth: { xs: 'auto', sm: '64px' },
                '&:hover': { backgroundColor: '#3D7A94' },
              }}
            >
              <Login sx={{ fontSize: 20 }} />
              <Box>Sign-up/Login</Box>
            </Box>
          ) : (
            <Box
              onClick={() => (window.location.href = '/api/auth/logout')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                border: '1px solid #5B9BB5',
                color: '#5B9BB5',
                borderRadius: 1,
                cursor: 'pointer',
                textTransform: 'none',
                '&:hover': { backgroundColor: 'rgba(91, 155, 181, 0.1)' },
              }}
            >
              Logout
            </Box>
          )}
        </Box>
      </Box>

      <Box sx={{ mt: 16, mb: 6, px: 2 }}>
        <Container maxWidth="md">
          <Paper elevation={2} sx={{ p: 4, backgroundColor: '#F5FAFC' }}>
            <Typography variant="overline" sx={{ color: isVideoBlog ? '#3D7A94' : '#5B9BB5', display: 'block', mb: 1 }}>
              {isVideoBlog ? 'Video blog' : 'Article'}
            </Typography>
            <Typography variant="h4" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 2 }}>
              {post.title}
            </Typography>
            <Typography variant="body2" sx={{ color: '#5B9BB5', opacity: 0.8, mb: 3 }}>
              Posted on: {new Date(post.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} • {post.authorName}
            </Typography>
            {postVideos.map((v, idx) =>
              getYouTubeEmbedUrl(v.url) ? (
                <Box key={`${v.url}-${idx}`} sx={{ mb: 3 }}>
                  {v.title ? (
                    <Typography variant="h6" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 1.5 }}>
                      {v.title}
                    </Typography>
                  ) : null}
                  <Box
                    sx={{
                      position: 'relative',
                      width: '100%',
                      pt: '56.25%',
                      borderRadius: 1,
                      overflow: 'hidden',
                      bgcolor: '#000',
                    }}
                  >
                    <Box
                      component="iframe"
                      src={getYouTubeEmbedUrl(v.url)}
                      title={v.title || `Video ${idx + 1}: ${post.title}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                    />
                  </Box>
                </Box>
              ) : null
            )}
            {post.imageUrl && (
              <Box
                component="img"
                src={post.imageUrl}
                alt={post.title}
                sx={{ width: '100%', maxHeight: 400, objectFit: 'cover', borderRadius: 1, mb: 3 }}
              />
            )}
            <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
              {post.content}
            </Typography>

            {isDoctorOrAdmin && (
              <Box sx={{ mt: 3, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                <Button
                  variant="outlined"
                  href={`${blogPath}/edit`}
                  sx={{ borderColor: '#5B9BB5', color: '#5B9BB5', '&:hover': { borderColor: '#3D7A94', backgroundColor: 'rgba(91, 155, 181, 0.1)' } }}
                >
                  Edit Post
                </Button>
                <Button variant="outlined" color="error" onClick={handleDeletePost}>
                  Delete Post
                </Button>
              </Box>
            )}
          </Paper>

          {relatedPosts.length > 0 && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 2 }}>
                Related posts
              </Typography>
              <Paper elevation={1} sx={{ p: 2, backgroundColor: '#F5FAFC', border: '1px solid #5B9BB5' }}>
                <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { mb: 1 } }}>
                  {relatedPosts.map((rp) => (
                    <Typography component="li" key={rp._id} variant="body1" sx={{ color: '#5B9BB5' }}>
                      <Box component="a" href={getPublicBlogPath(rp)} sx={{ color: '#3D7A94', textDecoration: 'underline' }}>
                        {rp.title}
                      </Box>
                    </Typography>
                  ))}
                </Box>
              </Paper>
            </Box>
          )}

          <Box sx={{ mt: 4 }}>
            <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 2 }}>
              Comments
            </Typography>

            {success && <Alert severity="success" sx={{ mb: 2 }}>Comment posted!</Alert>}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Paper elevation={2} sx={{ p: 3, mb: 3, backgroundColor: '#F5FAFC' }}>
              <Typography variant="subtitle2" sx={{ color: '#5B9BB5', mb: 2 }}>Leave a comment (no login required)</Typography>
              <Box component="form" onSubmit={handleSubmitComment}>
                <TextField
                  fullWidth
                  label="Your name"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  required
                  sx={{ mb: 2, '& .MuiOutlinedInput-root': { color: '#5B9BB5' }, '& .MuiInputLabel-root': { color: '#5B9BB5' } }}
                />
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Comment"
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  required
                  sx={{ mb: 2, '& .MuiOutlinedInput-root': { color: '#5B9BB5' }, '& .MuiInputLabel-root': { color: '#5B9BB5' } }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={submitting}
                  sx={{ backgroundColor: '#5B9BB5', color: '#000', '&:hover': { backgroundColor: '#3D7A94' } }}
                >
                  {submitting ? 'Posting...' : 'Post Comment'}
                </Button>
              </Box>
            </Paper>

            {(post.comments || []).length === 0 ? (
              <Typography variant="body2" sx={{ color: '#5B9BB5', opacity: 0.8 }}>No comments yet. Be the first!</Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {post.comments.map((c) => (
                  <Paper key={c.id} elevation={1} sx={{ p: 2, backgroundColor: '#EBF4F8', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ color: '#5B9BB5', fontWeight: 600 }}>{c.authorName}</Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5', mt: 0.5 }}>{c.content}</Typography>
                      <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7 }}>{new Date(c.createdAt).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</Typography>
                    </Box>
                    {isDoctorOrAdmin && (
                      <IconButton size="small" onClick={() => handleDeleteComment(c.id)} sx={{ color: '#5B9BB5' }} title="Remove comment">
                        <Delete />
                      </IconButton>
                    )}
                  </Paper>
                ))}
              </Box>
            )}
          </Box>
        </Container>
      </Box>
    </>
  );
}
