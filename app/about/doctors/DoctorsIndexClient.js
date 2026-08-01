'use client';

import Link from 'next/link';
import PublicTopMenu from '../../../components/PublicTopMenu';
import SEO from '../../../components/SEO';
import {
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Typography,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function DoctorsIndexClient({ doctors = [] }) {
  return (
    <>
      <SEO
        title="Our Doctors"
        description="Meet the physicians at Serenity by LuKaria — physician-guided virtual mental health care in Jamaica."
        canonical="https://www.lukariagroup.com/about/doctors"
      />
      <PublicTopMenu currentPath="/about" />
      <Container maxWidth="lg" sx={{ mt: 14, mb: 8 }}>
        <Button
          component={Link}
          href="/about"
          startIcon={<ArrowBack />}
          sx={{ mb: 2, textTransform: 'none', color: accentDark }}
        >
          About
        </Button>
        <Typography
          component="h1"
          variant="h3"
          sx={{ color: accent, fontWeight: 700, mb: 1 }}
        >
          Our Doctors
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 640 }}>
          Get to know the clinicians behind Serenity by LuKaria.
        </Typography>

        {doctors.length === 0 ? (
          <Paper
            elevation={0}
            sx={{ p: 4, border: '1px solid rgba(91,155,181,0.25)', textAlign: 'center' }}
          >
            <Typography color="text.secondary">
              Doctor profiles will appear here once published.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {doctors.map((doc) => (
              <Grid item xs={12} sm={6} md={4} key={doc.slug}>
                <Paper
                  component={Link}
                  href={doc.publicPath}
                  elevation={0}
                  sx={{
                    display: 'block',
                    p: 2.5,
                    height: '100%',
                    textDecoration: 'none',
                    color: 'inherit',
                    border: '1px solid rgba(91,155,181,0.25)',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      borderColor: accent,
                      boxShadow: '0 8px 24px rgba(61,122,148,0.12)',
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={doc.photoUrl || '/images/Lukaria_logo_small.webp'}
                    alt={doc.displayName}
                    sx={{
                      width: '100%',
                      aspectRatio: '1',
                      objectFit: 'cover',
                      borderRadius: 2,
                      mb: 2,
                      bgcolor: '#F5FAFC',
                    }}
                  />
                  <Typography variant="h6" sx={{ fontWeight: 700, color: accentDark }}>
                    {doc.displayName}
                  </Typography>
                  {doc.title && (
                    <Typography variant="body2" color="text.secondary">
                      {doc.title}
                    </Typography>
                  )}
                  {doc.headline && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {doc.headline}
                    </Typography>
                  )}
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </>
  );
}
