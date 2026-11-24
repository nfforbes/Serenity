'use client';

import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import Header from '../../components/Header';
import PageTitle from '../../components/PageTitle';
import { useConsultationAccess } from '../../hooks/useAccessControl';
import { useRequireFeature } from '../../hooks/useFeatureFlags';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Tabs,
  Tab,
  Divider,
  Grid,
  CardMedia,
  CardActionArea,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  CircularProgress,
  Paper,
  Pagination,
  Button,
  Stack,
  Alert,
  Link as MuiLink,
} from '@mui/material';
import {
  PlayArrow,
  Close as CloseIcon,
  VideoLibrary,
  ChevronLeft,
  ChevronRight,
} from '@mui/icons-material';

const accent = '#5B9BB5';

export default function MembershipPage() {
  const [activeTab, setActiveTab] = useState(0);
  const { user } = useUser();
  const [tabs, setTabs] = useState([]);
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState(null);

  const [videos, setVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videosError, setVideosError] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalVideos: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const pageSize = 5;

  useConsultationAccess();
  useRequireFeature('membership');

  const loadContent = useCallback(async () => {
    setContentLoading(true);
    setContentError(null);
    try {
      const res = await fetch('/api/membership/area');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load membership area');
      setTabs(data.content?.tabs || []);
      setActiveTab(0);
    } catch (err) {
      setContentError(err.message);
    } finally {
      setContentLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadContent();
  }, [user, loadContent]);

  const current = tabs[activeTab];

  useEffect(() => {
    if (current?.showVideoLibrary && user) {
      fetchVideos(currentPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, currentPage, user, current?.showVideoLibrary, current?.id]);

  const fetchVideos = async (page = 1) => {
    try {
      setVideosLoading(true);
      setVideosError(null);
      const response = await fetch(`/api/videos?page=${page}&pageSize=${pageSize}`);

      if (!response.ok) {
        throw new Error('Failed to fetch videos');
      }

      const data = await response.json();
      setVideos(data.videos || []);
      setPagination(
        data.pagination || {
          totalVideos: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        }
      );
    } catch (error) {
      console.error('Error fetching videos:', error);
      setVideosError(error.message || 'Failed to load videos');
    } finally {
      setVideosLoading(false);
    }
  };

  const handleTabChange = (_, newValue) => {
    setActiveTab(newValue);
    setCurrentPage(1);
  };

  const handlePageChange = (_, value) => {
    setCurrentPage(value);
  };

  const handlePreviousPage = () => {
    if (pagination.hasPreviousPage) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handleVideoClick = (video) => {
    setSelectedVideo(video);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedVideo(null);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown size';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const renderVideoLibrary = () => (
    <Box sx={{ mt: 2 }}>
      <Divider sx={{ my: 3 }} />
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ color: accent }}>
          <VideoLibrary sx={{ mr: 1, verticalAlign: 'middle' }} />
          Video Library
        </Typography>
        {pagination.totalVideos > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Showing {(currentPage - 1) * pageSize + 1} -{' '}
            {Math.min(currentPage * pageSize, pagination.totalVideos)} of{' '}
            {pagination.totalVideos} videos
          </Typography>
        )}
      </Box>

      {videosError && (
        <Paper sx={{ p: 2, mb: 2, backgroundColor: '#EBF4F8' }}>
          <Typography variant="body2" color="error">
            {videosError}
          </Typography>
        </Paper>
      )}

      {videosLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : videos.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center', backgroundColor: '#EBF4F8' }}>
          <Typography variant="body1" color="text.secondary">
            No videos available at this time.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {videos.map((video) => (
            <Grid item xs={12} sm={6} md={4} key={video.id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: '#ffffff',
                  border: '1px solid rgba(91, 155, 181, 0.35)',
                }}
              >
                <CardActionArea
                  onClick={() => handleVideoClick(video)}
                  sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                  }}
                >
                  <Box sx={{ position: 'relative', width: '100%' }}>
                    {video.thumbnail ? (
                      <CardMedia
                        component="img"
                        height="180"
                        image={video.thumbnail}
                        alt={video.name}
                        sx={{ objectFit: 'cover', width: '100%' }}
                      />
                    ) : (
                      <Box
                        sx={{
                          height: 180,
                          bgcolor: 'grey.900',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '100%',
                        }}
                      >
                        <PlayArrow sx={{ fontSize: 56, color: 'grey.600' }} />
                      </Box>
                    )}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        bgcolor: 'rgba(0, 0, 0, 0.7)',
                        borderRadius: 1,
                        px: 1,
                        py: 0.5,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <PlayArrow sx={{ color: 'white', fontSize: 20 }} />
                    </Box>
                  </Box>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography
                      variant="h6"
                      component="h3"
                      sx={{
                        mb: 1,
                        color: '#FFFFFF',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {video.name.replace(/\.[^/.]+$/, '')}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                      <Chip label={formatFileSize(video.size)} size="small" variant="outlined" />
                      <Chip
                        label={formatDate(video.lastModified)}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {!videosLoading && videos.length > 0 && pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Button
              variant="outlined"
              startIcon={<ChevronLeft />}
              onClick={handlePreviousPage}
              disabled={!pagination.hasPreviousPage}
            >
              Previous
            </Button>

            <Pagination
              count={pagination.totalPages}
              page={currentPage}
              onChange={handlePageChange}
              color="primary"
              size="large"
              showFirstButton
              showLastButton
            />

            <Button
              variant="outlined"
              endIcon={<ChevronRight />}
              onClick={handleNextPage}
              disabled={!pagination.hasNextPage}
            >
              Next
            </Button>
          </Stack>
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <PageTitle
          title="Membership Area"
          subtitle="Exclusive resources and programs to support your long-term wellness journey."
        />

        <Card sx={{ backgroundColor: '#F5FAFC' }}>
          <CardContent>
            {contentLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress sx={{ color: accent }} />
              </Box>
            ) : contentError ? (
              <Alert severity="error">{contentError}</Alert>
            ) : tabs.length === 0 ? (
              <Alert severity="info">Membership content is not available yet.</Alert>
            ) : (
              <>
                <Tabs
                  value={activeTab}
                  onChange={handleTabChange}
                  variant="scrollable"
                  scrollButtons="auto"
                  sx={{
                    mb: 2,
                    '& .MuiTabs-indicator': {
                      backgroundColor: accent,
                    },
                    '& .MuiTab-root': {
                      color: accent,
                      fontWeight: 600,
                      textTransform: 'none',
                      '&.Mui-selected': {
                        color: accent,
                      },
                    },
                  }}
                >
                  {tabs.map((tab) => (
                    <Tab key={tab.id} label={tab.label} />
                  ))}
                </Tabs>

                <Divider sx={{ mb: 3 }} />

                {current && (
                  <Box>
                    {current.description && (
                      <Typography
                        variant="body1"
                        sx={{ mb: 3, color: 'text.secondary', whiteSpace: 'pre-wrap' }}
                      >
                        {current.description}
                      </Typography>
                    )}

                    {(current.sections || []).map((section) => (
                      <Box key={section.id} sx={{ mb: 4 }}>
                        {section.title ? (
                          <Typography variant="h6" sx={{ color: accent, mb: 1 }}>
                            {section.title}
                          </Typography>
                        ) : null}
                        {section.description ? (
                          <Typography
                            variant="body1"
                            sx={{ mb: 1.5, color: 'text.secondary', whiteSpace: 'pre-wrap' }}
                          >
                            {section.description}
                          </Typography>
                        ) : null}

                        <Box
                          sx={{
                            display: 'grid',
                            gap: 2,
                            gridTemplateColumns: {
                              xs: '1fr',
                              sm: (section.items || []).some((i) => i.imageUrl)
                                ? 'repeat(auto-fill, minmax(240px, 1fr))'
                                : '1fr',
                            },
                          }}
                        >
                          {(section.items || []).map((item) => {
                            const body = (
                              <Box
                                sx={{
                                  p: 2,
                                  border: '1px solid #5B9BB5',
                                  borderRadius: 1,
                                  height: '100%',
                                  bgcolor: '#fff',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 1,
                                }}
                              >
                                {item.imageUrl ? (
                                  <Box
                                    component="img"
                                    src={item.imageUrl}
                                    alt={item.title}
                                    sx={{
                                      width: '100%',
                                      height: 160,
                                      objectFit: 'cover',
                                      borderRadius: 1,
                                    }}
                                  />
                                ) : null}
                                {item.title ? (
                                  <Typography
                                    variant="body1"
                                    sx={{ color: accent, fontWeight: 600 }}
                                  >
                                    {item.title}
                                  </Typography>
                                ) : null}
                                {item.description ? (
                                  <Typography
                                    variant="body2"
                                    sx={{ color: 'text.secondary', whiteSpace: 'pre-wrap' }}
                                  >
                                    {item.description}
                                  </Typography>
                                ) : null}
                              </Box>
                            );

                            if (item.linkUrl) {
                              return (
                                <MuiLink
                                  key={item.id}
                                  href={item.linkUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  underline="none"
                                  sx={{ display: 'block', color: 'inherit' }}
                                >
                                  {body}
                                </MuiLink>
                              );
                            }
                            return <Box key={item.id}>{body}</Box>;
                          })}
                        </Box>
                      </Box>
                    ))}

                    {current.showVideoLibrary ? renderVideoLibrary() : null}
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Container>

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: 'black',
          },
        }}
      >
        <DialogTitle
          component="div"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: 'white',
          }}
        >
          <Typography variant="h6" component="span" sx={{ color: 'white' }}>
            {selectedVideo?.name.replace(/\.[^/.]+$/, '')}
          </Typography>
          <IconButton onClick={handleCloseDialog} sx={{ color: 'white' }} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, bgcolor: 'black' }}>
          {selectedVideo && (
            <video
              controls
              autoPlay
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: '70vh',
              }}
              src={selectedVideo.downloadUrl}
            >
              Your browser does not support the video tag.
            </video>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
