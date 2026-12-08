'use client';

import {
  Container,
  Typography,
  Box,
  Grid,
  Paper,
  Button,
} from '@mui/material';
import {
  ChatBubbleOutline,
  Medication,
  HealthAndSafety,
  VideoCall,
  Security,
  Assignment,
} from '@mui/icons-material';
import Link from 'next/link';
import { BOOKING_PAGE_PATH } from '../../lib/booking';

/**
 * Below-the-fold sections code-split to reduce initial JS and improve LCP/TBT.
 */
export default function HomeBelowFold() {
  return (
    <Box component="section" className="home-snap-section" sx={{ width: '100%' }}>
      {/* How the Program Works */}
      <Box sx={{ width: '100%', backgroundColor: '#F5FAFC', py: 6, px: 2 }}>
        <Container maxWidth="lg">
          <Typography component="h2" variant="h4" sx={{ color: '#000', fontFamily: 'serif', fontWeight: 600, textAlign: 'center', mb: 4 }}>
            How the Program Works
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={0} sx={{ p: 2.5, height: '100%', border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff' }}>
                <ChatBubbleOutline sx={{ fontSize: 36, color: '#5B9BB5', mb: 1 }} />
                <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 1 }}>1-on-1 Consultation</Typography>
                <Typography variant="body2" sx={{ color: '#333' }}>
                Discuss your symptoms, medical history, concerns and goals; then develop a personalized plan.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={0} sx={{ p: 2.5, height: '100%', border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff' }}>
                <Medication sx={{ fontSize: 36, color: '#5B9BB5', mb: 1 }} />
                <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 1 }}>Evidence-Based Options</Typography>
                <Typography variant="body2" sx={{ color: '#333' }}>
                  Education, therapy partnerships, and medication when appropriate—chosen with you based on clinical fit and safety.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={0} sx={{ p: 2.5, height: '100%', border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff' }}>
                <HealthAndSafety sx={{ fontSize: 36, color: '#5B9BB5', mb: 1 }} />
                <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 1 }}>Ongoing Support</Typography>
                <Typography variant="body2" sx={{ color: '#333' }}>
                  Receive continuous monitoring, guidance, and encouragement to ensure safe and effective results.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={0} sx={{ p: 2.5, height: '100%', border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff' }}>
                <VideoCall sx={{ fontSize: 36, color: '#5B9BB5', mb: 1 }} />
                <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 1 }}>Virtual Appointments</Typography>
                <Typography variant="body2" sx={{ color: '#333' }}>
                  Convenient secure virtual check-ins with your therapist from the comfort of your home.
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Final CTA */}
      <Box sx={{ width: '100%', backgroundColor: '#EBF4F8', py: 6, px: 2, position: 'relative' }}>
        <Container maxWidth="md">
          <Typography component="h2" variant="h4" sx={{ color: '#000', fontFamily: 'serif', fontWeight: 700, textAlign: 'center', mb: 1 }}>
            Ready for support? Start Your Serenitì Journey Today!
          </Typography>
          <Typography variant="body1" sx={{ color: '#333', textAlign: 'center', mb: 4 }}>
            Schedule your initial consultation and begin personalized mental health care now.
          </Typography>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 2, border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff', height: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <Security sx={{ fontSize: 32, color: '#5B9BB5', mt: 0.25 }} />
                  <Box>
                    <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 0.5 }}>Clinically Grounded</Typography>
                    <Typography variant="body2" sx={{ color: '#333' }}>
                      Care informed by evidence, safety, and your lived experience.
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 2, border: '1px solid #5B9BB5', borderRadius: 1, backgroundColor: '#fff', height: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <Assignment sx={{ fontSize: 32, color: '#5B9BB5', mt: 0.25 }} />
                  <Box>
                    <Typography component="h3" variant="h6" sx={{ color: '#000', fontWeight: 600, mb: 0.5 }}>On-going care and support</Typography>
                    <Typography variant="body2" sx={{ color: '#333' }}>
                      Regular follow-up and adjustments so your plan stays aligned with your needs.
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          </Grid>
          <Box sx={{ textAlign: 'center' }}>
            <Button
              component={Link}
              href={BOOKING_PAGE_PATH}
              variant="contained"
              size="large"
              sx={{
                textTransform: 'none',
                backgroundColor: '#5B9BB5',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '1.1rem',
                px: 4,
                py: 1.5,
                '&:hover': { backgroundColor: '#3D7A94' },
              }}
            >
              Get Started
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
