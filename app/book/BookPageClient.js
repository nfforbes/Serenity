'use client';

import Link from 'next/link';
import PublicTopMenu from '../../components/PublicTopMenu';
import SEO from '../../components/SEO';
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowForward } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function DoctorBookingOption({ doctor }) {
  return (
    <Box
      component="article"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        gap: 2.5,
        py: 2.5,
        borderBottom: '1px solid rgba(91,155,181,0.28)',
        '&:last-of-type': { borderBottom: 'none' },
      }}
    >
      {doctor.photoUrl ? (
        <Box
          component="img"
          src={doctor.photoUrl}
          alt=""
          sx={{
            width: { xs: 96, sm: 112 },
            height: { xs: 96, sm: 112 },
            borderRadius: '50%',
            objectFit: 'cover',
            flexShrink: 0,
            alignSelf: { xs: 'center', sm: 'flex-start' },
          }}
        />
      ) : (
        <Box
          aria-hidden
          sx={{
            width: { xs: 96, sm: 112 },
            height: { xs: 96, sm: 112 },
            borderRadius: '50%',
            flexShrink: 0,
            alignSelf: { xs: 'center', sm: 'flex-start' },
            bgcolor: 'rgba(91,155,181,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: accentDark,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '2rem',
            fontWeight: 700,
          }}
        >
          {(doctor.name || 'D').charAt(0)}
        </Box>
      )}

      <Box sx={{ flex: 1, minWidth: 0, textAlign: { xs: 'center', sm: 'left' } }}>
        <Typography
          component="h2"
          variant="h5"
          sx={{
            color: '#111',
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontWeight: 700,
            mb: 0.5,
          }}
        >
          {doctor.name}
        </Typography>
        {doctor.title ? (
          <Typography variant="subtitle1" sx={{ color: accentDark, fontWeight: 600, mb: 0.75 }}>
            {doctor.title}
          </Typography>
        ) : null}
        {doctor.headline ? (
          <Typography variant="body2" sx={{ color: '#555', mb: 1.5, lineHeight: 1.6 }}>
            {doctor.headline}
          </Typography>
        ) : null}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.25}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent={{ xs: 'center', sm: 'flex-start' }}
        >
          <Button
            component="a"
            href={doctor.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="contained"
            endIcon={<ArrowForward />}
            sx={{
              textTransform: 'none',
              bgcolor: accent,
              color: '#fff',
              fontWeight: 700,
              px: 2.5,
              py: 1.1,
              '&:hover': { bgcolor: accentDark },
            }}
          >
            {doctor.bookingLabel || 'Book an appointment'}
          </Button>
          {doctor.profilePath ? (
            <Button
              component={Link}
              href={doctor.profilePath}
              sx={{ textTransform: 'none', color: accentDark, fontWeight: 600 }}
            >
              View profile
            </Button>
          ) : null}
        </Stack>
      </Box>
    </Box>
  );
}

export default function BookPageClient({ doctors = [], orgFallback = null }) {
  const options =
    doctors.length > 0 ? doctors : orgFallback ? [orgFallback] : [];

  return (
    <>
      <SEO
        title="Book an Appointment"
        description="Choose a Serenitì by LuKaria clinician and book your virtual mental health consultation in Jamaica."
        canonical="https://serenity.lukariagroup.com/book"
      />
      <PublicTopMenu currentPath="/book" />
      <Box
        sx={{
          minHeight: '100vh',
          background:
            'linear-gradient(180deg, #EBF4F8 0%, #F7FBFD 42%, #ffffff 100%)',
        }}
      >
        <Container maxWidth="md" sx={{ pt: 14, pb: 8 }}>
          <Typography
            component="h1"
            variant="h3"
            sx={{
              color: '#111',
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontWeight: 700,
              mb: 1,
              fontSize: { xs: '1.85rem', sm: '2.35rem' },
            }}
          >
            Book an appointment
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: '#444', mb: 4, maxWidth: 560, lineHeight: 1.65 }}
          >
            Choose a clinician to continue. You&apos;ll open their scheduling page to pick a time
            that works for you.
          </Typography>

          {options.length === 0 ? (
            <Alert severity="info" sx={{ mb: 2 }}>
              Booking links are not configured yet. Please{' '}
              <Link href="/contact" style={{ color: accentDark, fontWeight: 600 }}>
                contact us
              </Link>{' '}
              and we&apos;ll help you schedule.
            </Alert>
          ) : (
            <Box
              sx={{
                bgcolor: 'rgba(255,255,255,0.72)',
                borderTop: '1px solid rgba(91,155,181,0.35)',
                borderBottom: '1px solid rgba(91,155,181,0.35)',
                px: { xs: 0, sm: 1 },
              }}
            >
              {options.map((doctor) => (
                <DoctorBookingOption
                  key={doctor.doctorId || doctor.bookingUrl}
                  doctor={doctor}
                />
              ))}
            </Box>
          )}
        </Container>
      </Box>
    </>
  );
}
