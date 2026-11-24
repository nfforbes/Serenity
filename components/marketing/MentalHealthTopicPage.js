'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useBookingUrl, DEFAULT_BOOKING_URL } from '../../hooks/useBookingUrl';
import PublicTopMenu from '../PublicTopMenu';
import PublicTopBar from '../PublicTopBar';
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Typography,
} from '@mui/material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

/**
 * Shared shell for public mental health topic pages.
 * @param {{ topic: import('../../lib/mental-health-pages').MENTAL_HEALTH_TOPICS[string] }} props
 */
export default function MentalHealthTopicPage({ topic }) {
  const { bookingUrl } = useBookingUrl();
  if (!topic) return null;

  const schema = {
    '@context': 'https://schema.org',
    '@type': topic.schemaType || 'MedicalWebPage',
    name: topic.schemaName || topic.h1,
    description: topic.schemaDescription || topic.lead,
    url: `https://www.lukariagroup.com${topic.path}`,
    provider: {
      '@type': 'MedicalOrganization',
      name: 'Serenitì by LuKaria',
      url: 'https://www.lukariagroup.com',
      areaServed: { '@type': 'Country', name: 'Jamaica' },
    },
  };

  return (
    <>
      <PublicTopMenu currentPath={topic.path} />
      <PublicTopBar />
      <Container maxWidth="lg" sx={{ mt: 14, mb: 8 }}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />

        {topic.crisisBanner ? (
          <Alert severity="error" sx={{ mb: 3 }}>
            <strong>If you are in immediate danger:</strong> call local emergency services
            now (Jamaica: <strong>119</strong> for police, <strong>110</strong> for ambulance)
            or go to the nearest emergency department. This website is not a crisis hotline.
          </Alert>
        ) : null}

        <Box sx={{ mb: 4 }}>
          <Typography
            component="h1"
            variant="h3"
            sx={{ color: accent, fontWeight: 700, mb: 1 }}
          >
            {topic.h1}
          </Typography>
          {topic.image ? (
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                maxWidth: 960,
                aspectRatio: '16 / 9',
                borderRadius: 2,
                overflow: 'hidden',
                mb: 3,
                border: `1px solid ${accent}40`,
                bgcolor: '#F5FAFC',
              }}
            >
              <Image
                src={topic.image}
                alt={topic.imageAlt || topic.h1}
                fill
                sizes="(max-width: 960px) 100vw, 960px"
                quality={80}
                priority
                style={{ objectFit: 'cover' }}
              />
            </Box>
          ) : null}
          <Typography variant="body1" sx={{ color: '#333', maxWidth: 900, mb: 3 }}>
            {topic.lead}
          </Typography>
          <Button
            component="a"
            href={bookingUrl || DEFAULT_BOOKING_URL}
            variant="contained"
            sx={{
              backgroundColor: accent,
              color: '#ffffff',
              fontWeight: 700,
              px: 4,
              py: 1.5,
              fontSize: '1.1rem',
              textTransform: 'none',
              '&:hover': { backgroundColor: accentDark },
            }}
          >
            Schedule an Appointment
          </Button>
        </Box>

        <Grid container spacing={3} sx={{ mb: 4 }}>
          {(topic.cards || []).map((card) => (
            <Grid item xs={12} md={4} key={card.title}>
              <Paper
                variant="outlined"
                sx={{ p: 2.5, height: '100%', borderColor: accent }}
              >
                <Typography variant="h6" sx={{ color: accent, mb: 1 }}>
                  {card.title}
                </Typography>
                <Typography variant="body2" sx={{ color: '#333' }}>
                  {card.body}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {(topic.sections || []).map((section) => (
          <Paper
            key={section.title}
            variant="outlined"
            sx={{ p: 3, borderColor: accent, mb: 3 }}
          >
            <Typography variant="h5" sx={{ color: accent, mb: 1 }}>
              {section.title}
            </Typography>
            <Typography variant="body1" sx={{ color: '#333', lineHeight: 1.75 }}>
              {section.body}
            </Typography>
          </Paper>
        ))}

        <Paper variant="outlined" sx={{ p: 3, borderColor: accent, mb: 4 }}>
          <Typography variant="h5" sx={{ color: accent, mb: 2 }}>
            The Serenitì virtual care path
          </Typography>
          <Typography variant="body1" sx={{ color: '#333', lineHeight: 1.75, mb: 2 }}>
            Book a consultation, complete a brief intake, meet virtually with a physician,
            and leave with a clear plan—education, referrals, and follow-up shaped around
            your needs. Fees and what is included are explained before you commit.
          </Typography>
          <Typography variant="body2" sx={{ color: '#555', fontStyle: 'italic' }}>
            Educational content on this site does not replace personalized medical advice,
            diagnosis, or emergency care.
          </Typography>
        </Paper>

        {topic.resources ? (
          <Paper variant="outlined" sx={{ p: 3, borderColor: accent, mb: 4 }}>
            <Typography variant="h5" sx={{ color: accent, mb: 2 }}>
              {topic.resources.title || 'Resources'}
            </Typography>
            {(topic.resources.paragraphs || []).map((p) => (
              <Typography
                key={p.slice(0, 40)}
                variant="body1"
                sx={{ color: '#333', lineHeight: 1.75, mb: 2 }}
              >
                {p}
              </Typography>
            ))}
            {(topic.resources.links || []).map((link) => (
              <Typography key={link.href} variant="body1" sx={{ color: '#333', mb: 1 }}>
                {link.label ? `${link.label}: ` : null}
                <Box
                  component="a"
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: accentDark, fontWeight: 600 }}
                >
                  {link.href}
                </Box>
              </Typography>
            ))}
          </Paper>
        ) : null}

        {topic.related?.length ? (
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ color: accentDark, mb: 1.5 }}>
              Related topics
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {topic.related.map((link) => (
                <Button
                  key={link.href}
                  component={Link}
                  href={link.href}
                  variant="outlined"
                  sx={{
                    textTransform: 'none',
                    borderColor: accent,
                    color: accentDark,
                  }}
                >
                  {link.label}
                </Button>
              ))}
            </Box>
          </Box>
        ) : null}
      </Container>
    </>
  );
}
