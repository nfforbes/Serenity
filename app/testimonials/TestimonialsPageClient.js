'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PublicTopMenu from '../../components/PublicTopMenu';
import PublicTopBar from '../../components/PublicTopBar';
import { useTestimonialsPublic } from '../../hooks/useTestimonialsPublic';
import {
  Container,
  Typography,
  Box,
  Grid,
  Paper,
  Alert,
  CircularProgress,
} from '@mui/material';

export default function TestimonialsPageClient() {
  const router = useRouter();
  const { enabled, items, loading } = useTestimonialsPublic();

  useEffect(() => {
    if (!loading && !enabled) {
      router.replace('/');
    }
  }, [loading, enabled, router]);

  if (loading || !enabled) {
    return (
      <>
        <PublicTopMenu currentPath="/testimonials" />
        <PublicTopBar />
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 16 }}>
          <CircularProgress sx={{ color: '#5B9BB5' }} />
        </Box>
      </>
    );
  }

  return (
    <>
      <PublicTopMenu currentPath="/testimonials" />
      <PublicTopBar />
      <Container maxWidth="lg" sx={{ mt: 14, mb: 8 }}>
        <Box sx={{ mb: 4 }}>
          <Typography
            component="h1"
            variant="h3"
            sx={{ color: '#5B9BB5', fontWeight: 700, mb: 1 }}
          >
            Patient Testimonials
          </Typography>
          <Typography variant="body1" sx={{ color: '#333', maxWidth: 900 }}>
            Real feedback from patients who agreed to share their experience with Serenitì by
            LuKaria. Individual results vary and each treatment plan is personalized.
          </Typography>
        </Box>

        <Alert severity="info" sx={{ mb: 3 }}>
          Testimonials are anonymized to protect patient privacy and are shared with consent.
        </Alert>

        <Grid container spacing={3}>
          {items.map((item) => (
            <Grid item xs={12} md={items.length === 1 ? 12 : 4} key={item.id}>
              <Paper
                variant="outlined"
                sx={{ p: 2.5, height: '100%', borderColor: '#5B9BB5' }}
              >
                <Typography
                  variant="body1"
                  sx={{ color: '#333', lineHeight: 1.75, fontStyle: 'italic' }}
                >
                  &quot;{item.quote}&quot;
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 1.5, color: '#666' }}
                >
                  — {item.author}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}
