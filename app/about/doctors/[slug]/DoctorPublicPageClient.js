'use client';

import Link from 'next/link';
import PublicTopMenu from '../../../../components/PublicTopMenu';
import SEO from '../../../../components/SEO';
import { BOOKING_PAGE_PATH } from '../../../../lib/booking';
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowBack,
  Facebook,
  Instagram,
  Language,
  LinkedIn,
  OpenInNew,
  YouTube,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function SocialIcon({ platform }) {
  switch (platform) {
    case 'instagram':
      return <Instagram />;
    case 'linkedin':
      return <LinkedIn />;
    case 'facebook':
      return <Facebook />;
    case 'youtube':
      return <YouTube />;
    default:
      return <Language />;
  }
}

export default function DoctorPublicPageClient({ doctor }) {
  if (!doctor) return null;

  return (
    <>
      <SEO
        title={`${doctor.displayName}${doctor.title ? ` — ${doctor.title}` : ''}`}
        description={
          doctor.headline ||
          doctor.bio?.slice(0, 155) ||
          `${doctor.displayName} at Serenitì by LuKaria`
        }
        canonical={`https://www.lukariagroup.com/about/doctors/${doctor.slug}`}
      />
      <PublicTopMenu currentPath="/about" />
      <Container maxWidth="md" sx={{ mt: 14, mb: 8 }}>
        <Button
          component={Link}
          href="/about/doctors"
          startIcon={<ArrowBack />}
          sx={{ mb: 3, textTransform: 'none', color: accentDark }}
        >
          Our Doctors
        </Button>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={3}
          alignItems={{ sm: 'flex-start' }}
          sx={{ mb: 4 }}
        >
          <Box
            component="img"
            src={doctor.photoUrl || '/images/Lukaria_logo_small.webp'}
            alt={doctor.displayName}
            sx={{
              width: { xs: '100%', sm: 220 },
              maxWidth: 280,
              aspectRatio: '1',
              objectFit: 'cover',
              borderRadius: 3,
              bgcolor: '#F5FAFC',
              border: '1px solid rgba(91,155,181,0.25)',
            }}
          />
          <Box sx={{ flex: 1 }}>
            <Typography component="h1" variant="h3" sx={{ fontWeight: 700, color: accentDark }}>
              {doctor.displayName}
            </Typography>
            {doctor.title && (
              <Typography variant="h6" sx={{ color: accent, mt: 0.5, fontWeight: 500 }}>
                {doctor.title}
              </Typography>
            )}
            {doctor.headline && (
              <Typography variant="body1" sx={{ mt: 1.5, color: 'text.secondary' }}>
                {doctor.headline}
              </Typography>
            )}
            {doctor.specialties?.length > 0 && (
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mt: 2 }}>
                {doctor.specialties.map((s) => (
                  <Chip key={s} label={s} size="small" sx={{ bgcolor: '#EBF4F8' }} />
                ))}
              </Stack>
            )}
            {doctor.socialLinks?.length > 0 && (
              <Stack direction="row" spacing={0.5} sx={{ mt: 2 }}>
                {doctor.socialLinks.map((s) => (
                  <IconButton
                    key={`${s.platform}-${s.url}`}
                    component="a"
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label || s.platform}
                    sx={{ color: accentDark }}
                  >
                    <SocialIcon platform={s.platform} />
                  </IconButton>
                ))}
              </Stack>
            )}
            <Button
              component={Link}
              href={BOOKING_PAGE_PATH}
              variant="contained"
              sx={{
                mt: 3,
                textTransform: 'none',
                bgcolor: accent,
                '&:hover': { bgcolor: accentDark },
              }}
            >
              Book an appointment
            </Button>
          </Box>
        </Stack>

        {doctor.bio && (
          <>
            <Typography variant="h5" sx={{ fontWeight: 700, color: accentDark, mb: 1.5 }}>
              About
            </Typography>
            <Typography
              variant="body1"
              sx={{ whiteSpace: 'pre-wrap', mb: 4, lineHeight: 1.7 }}
            >
              {doctor.bio}
            </Typography>
          </>
        )}

        {doctor.credentials?.length > 0 && (
          <>
            <Typography variant="h5" sx={{ fontWeight: 700, color: accentDark, mb: 1.5 }}>
              Credentials
            </Typography>
            <Stack spacing={1} sx={{ mb: 4 }}>
              {doctor.credentials.map((c) => (
                <Box key={`${c.label}-${c.detail}`}>
                  <Typography fontWeight={600}>{c.label}</Typography>
                  {c.detail && (
                    <Typography variant="body2" color="text.secondary">
                      {c.detail}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </>
        )}

        {doctor.mediaLinks?.length > 0 && (
          <>
            <Typography variant="h5" sx={{ fontWeight: 700, color: accentDark, mb: 1.5 }}>
              Media
            </Typography>
            <Stack spacing={1.25} sx={{ mb: 4 }}>
              {doctor.mediaLinks.map((m) => (
                <Button
                  key={`${m.title}-${m.url}`}
                  component="a"
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNew />}
                  sx={{
                    justifyContent: 'flex-start',
                    textTransform: 'none',
                    color: accentDark,
                  }}
                >
                  {m.title}
                  {m.kind ? ` (${m.kind})` : ''}
                </Button>
              ))}
            </Stack>
          </>
        )}

        {doctor.gallery?.length > 0 && (
          <>
            <Divider sx={{ mb: 3 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, color: accentDark, mb: 2 }}>
              Gallery
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  sm: 'repeat(3, 1fr)',
                },
                gap: 1.5,
              }}
            >
              {doctor.gallery.map((g) => (
                <Box
                  key={g.url}
                  component="img"
                  src={g.url}
                  alt={g.caption || doctor.displayName}
                  sx={{
                    width: '100%',
                    aspectRatio: '1',
                    objectFit: 'cover',
                    borderRadius: 2,
                  }}
                />
              ))}
            </Box>
          </>
        )}
      </Container>
    </>
  );
}
