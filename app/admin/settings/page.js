'use client';

import Link from 'next/link';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useAdminAccess } from '../../../hooks/useAccessControl';
import { hasAnyRole, rolesFromAuth0User } from '../../../lib/roles';
import Header from '../../../components/Header';
import {
  Box,
  Container,
  Grid,
  Paper,
  Typography,
  Button,
} from '@mui/material';
import {
  Email as EmailIcon,
  MailOutline,
  Groups,
  ChevronRight,
  Event,
  FolderShared,
  Payments,
  CalendarMonth,
  Badge,
  Storefront,
  Quiz,
  Map,
  Tune,
  FormatQuote,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

const SETTINGS_CARDS = [
  {
    title: 'Site & contact',
    description:
      'WhatsApp, phone, email, address, tagline, and footer description for the public site.',
    href: '/admin/settings/site',
    icon: Storefront,
  },
  {
    title: 'Contact page',
    description:
      'Map locations (Google CID / place links), office hours, and the Google review link & QR on /contact.',
    href: '/admin/settings/contact',
    icon: Map,
  },
  {
    title: 'FAQ',
    description: 'Edit FAQ tabs and Q&A shown on the public /faq page.',
    href: '/admin/settings/faq',
    icon: Quiz,
  },
  {
    title: 'Testimonials',
    description:
      'Add patient quotes and authors, enable the public page, and choose how many show (random, specific, or combined).',
    href: '/admin/settings/testimonials',
    icon: FormatQuote,
  },
  {
    title: 'Email',
    description: 'Connect Microsoft 365 or Gmail for outbound clinic email.',
    href: '/admin/settings/email',
    icon: EmailIcon,
  },
  {
    title: 'Invite email',
    description: 'Edit the subject and body sent when you invite a user.',
    href: '/admin/settings/invite-email',
    icon: MailOutline,
  },
  {
    title: 'Calendar',
    description:
      'Clinic-wide booking defaults (Calendly). Used when a doctor has not set their own calendar.',
    href: '/admin/settings/calendar',
    icon: Event,
  },
  {
    title: 'File Storage',
    description:
      'Configure SharePoint or Google Drive for patient lab result uploads (types and max size).',
    href: '/admin/settings/file-storage',
    icon: FolderShared,
  },
  {
    title: 'Payments',
    description:
      'Scotiabank Fiserv Hosted Payment Page — Store ID, shared secret, and enable card checkout.',
    href: '/admin/settings/payments',
    icon: Payments,
  },
  {
    title: 'Membership',
    description:
      'Configure Membership Area tabs/sections/items and Serenitì Sustain plan offerings.',
    href: '/admin/settings/membership',
    icon: Groups,
  },
  {
    title: 'Feature toggles',
    description:
      'Turn modules on or off — weight logging, medication tracker, meal tracker, blog, WhatsApp, and more.',
    href: '/admin/settings/features',
    icon: Tune,
  },
];

export default function AdminSettingsHubPage() {
  useAdminAccess();
  const { user } = useUser();
  const roles = user?.roles || user?.groups || rolesFromAuth0User(user) || [];
  const isDoctor = hasAnyRole(roles, ['Doctor']);

  const cards = [
    ...(isDoctor
      ? [
          {
            title: 'My Calendar',
            description:
              'Your personal Calendly booking settings for patient scheduling.',
            href: '/doctor/calendar',
            icon: CalendarMonth,
          },
          {
            title: 'My Public Profile',
            description:
              'Photo, credentials, social and media links for your About → Our Doctors page.',
            href: '/doctor/profile',
            icon: Badge,
          },
        ]
      : []),
    ...SETTINGS_CARDS,
  ];

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, color: accentDark }}>
          System Settings
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Choose a configuration area to manage.
        </Typography>

        <Grid container spacing={3}>
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Grid item xs={12} md={4} key={card.href}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    height: '100%',
                    border: '1px solid rgba(91, 155, 181, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Icon sx={{ color: accent }} />
                    <Typography variant="h6" sx={{ color: accentDark }}>
                      {card.title}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flex: 1 }}>
                    {card.description}
                  </Typography>
                  <Button
                    component={Link}
                    href={card.href}
                    endIcon={<ChevronRight />}
                    sx={{
                      alignSelf: 'flex-start',
                      textTransform: 'none',
                      color: accentDark,
                    }}
                  >
                    Configure
                  </Button>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </>
  );
}
