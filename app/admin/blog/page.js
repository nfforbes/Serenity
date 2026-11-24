'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useUser } from '@auth0/nextjs-auth0/client';
import Header from '../../../components/Header';
import { useAdminAccess } from '../../../hooks/useAccessControl';
import { useRequireFeature } from '../../../hooks/useFeatureFlags';
import { getPublicBlogPath } from '../../../lib/blog-url';
import { isVideoBlogPost } from '../../../lib/blog-videos';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import {
  Add,
  Article,
  Check,
  Close,
  Delete,
  Edit,
  OndemandVideo,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function statusOf(post) {
  return post?.status || 'published';
}

function AdminBlogManageInner() {
  useAdminAccess();
  useRequireFeature('blog');
  const { user } = useUser();
  const searchParams = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [showSubmitted, setShowSubmitted] = useState(false);

  const isAdmin =
    user &&
    ((user.groups && user.groups.includes('Admin')) ||
      (user['https://lukariagroup.com/roles'] &&
        user['https://lukariagroup.com/roles'].includes('Admin')));

  useEffect(() => {
    if (searchParams.get('submitted') === '1') {
      setShowSubmitted(true);
      setFilter(1);
    }
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/blog?manage=1', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load posts');
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (filter === 1) return posts.filter((p) => statusOf(p) === 'pending');
    if (filter === 2) return posts.filter((p) => statusOf(p) === 'published');
    if (filter === 3) return posts.filter((p) => statusOf(p) === 'rejected');
    return posts;
  }, [posts, filter]);

  const pendingCount = posts.filter((p) => statusOf(p) === 'pending').length;

  const moderate = async (post, action) => {
    const id = post._id?.toString?.() || post._id;
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/blog/${id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Moderation failed');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    const id = post._id?.toString?.() || post._id;
    setBusyId(id);
    try {
      const res = await fetch(`/api/blog/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 2,
            flexWrap: 'wrap',
            mb: 3,
          }}
        >
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
              Manage Blog
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Doctors can submit text and video posts for approval. Admin posts are published
              immediately.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button
              component={Link}
              href="/blog/new/article"
              variant="contained"
              startIcon={<Article />}
              sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
            >
              New article
            </Button>
            <Button
              component={Link}
              href="/blog/new/video"
              variant="outlined"
              startIcon={<OndemandVideo />}
              sx={{ textTransform: 'none', borderColor: accent, color: accentDark }}
            >
              New video
            </Button>
            <Button component={Link} href="/blog" sx={{ textTransform: 'none', color: accentDark }}>
              View public blog
            </Button>
          </Stack>
        </Box>

        {showSubmitted && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setShowSubmitted(false)}>
            Post submitted for Admin approval. It will appear on the public blog once approved.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Tabs
          value={filter}
          onChange={(_, v) => setFilter(v)}
          sx={{
            mb: 2,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTabs-indicator': { backgroundColor: accent },
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              color: accent,
              '&.Mui-selected': { color: accentDark },
            },
          }}
        >
          <Tab label={`All (${posts.length})`} />
          <Tab label={`Pending (${pendingCount})`} />
          <Tab label="Published" />
          <Tab label="Rejected" />
        </Tabs>

        {loading ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <CircularProgress sx={{ color: accent }} />
          </Box>
        ) : filtered.length === 0 ? (
          <Alert severity="info">No posts in this view.</Alert>
        ) : (
          <Stack spacing={1.5}>
            {filtered.map((post) => {
              const id = post._id?.toString?.() || post._id;
              const status = statusOf(post);
              const video = isVideoBlogPost(post);
              const path = getPublicBlogPath(post);
              const busy = busyId === id;

              return (
                <Paper
                  key={id}
                  elevation={0}
                  sx={{
                    p: 2,
                    border: '1px solid rgba(91, 155, 181, 0.25)',
                    bgcolor: status === 'pending' ? '#FFF8E7' : '#fff',
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 2,
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 200 }}>
                      <Typography variant="h6" sx={{ color: '#2C3E50', mb: 0.5 }}>
                        {post.title}
                      </Typography>
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                        <Chip
                          size="small"
                          label={status}
                          color={
                            status === 'published'
                              ? 'success'
                              : status === 'pending'
                                ? 'warning'
                                : 'default'
                          }
                        />
                        <Chip
                          size="small"
                          icon={video ? <OndemandVideo /> : <Article />}
                          label={video ? 'Video' : 'Article'}
                          variant="outlined"
                        />
                        {post.authorName && (
                          <Chip size="small" label={post.authorName} variant="outlined" />
                        )}
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {post.createdAt
                          ? new Date(post.createdAt).toLocaleString()
                          : 'Unknown date'}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                      {isAdmin && status === 'pending' && (
                        <>
                          <Button
                            size="small"
                            startIcon={<Check />}
                            disabled={busy}
                            onClick={() => moderate(post, 'approve')}
                            sx={{ textTransform: 'none', color: '#2E7D32' }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            startIcon={<Close />}
                            disabled={busy}
                            onClick={() => moderate(post, 'reject')}
                            sx={{ textTransform: 'none', color: '#C62828' }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {status === 'published' && (
                        <Button
                          component={Link}
                          href={path}
                          size="small"
                          sx={{ textTransform: 'none' }}
                        >
                          View
                        </Button>
                      )}
                      <IconButton
                        component={Link}
                        href={`/blog/${post.slug || id}/edit`}
                        aria-label="Edit"
                        size="small"
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        aria-label="Delete"
                        size="small"
                        color="error"
                        disabled={busy}
                        onClick={() => handleDelete(post)}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        )}

        {!isAdmin && (
          <Alert severity="info" sx={{ mt: 3 }} icon={<Add />}>
            As a Doctor, new posts are submitted for Admin approval before they appear on the
            public blog.
          </Alert>
        )}
      </Container>
    </>
  );
}

export default function AdminBlogManagePage() {
  return (
    <Suspense
      fallback={
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: accent }} />
        </Box>
      }
    >
      <AdminBlogManageInner />
    </Suspense>
  );
}
