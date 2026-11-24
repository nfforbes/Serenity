'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import Header from '../../components/Header';
import PageTitle from '../../components/PageTitle';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchProfile } from '../../store/slices/profileSlice';
import { canAccessPage, useBasicAccess } from '../../hooks/useAccessControl';
import { useFeatureFlags } from '../../hooks/useFeatureFlags';
import { useBookingUrl, DEFAULT_BOOKING_LABEL } from '../../hooks/useBookingUrl';
import { PATH_FEATURE_FLAGS } from '../../lib/feature-flags-shared';
import {
  Container,
  Typography,
  Button,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Login,
  Dashboard,
  Person,
  Description,
  Groups,
  MedicalServices,
  Scale,
  Medication,
  Restaurant,
  AdminPanelSettings,
  Schedule,
  Report,
  Settings,
  Science,
  CreditCard,
  ReceiptLong,
} from '@mui/icons-material';

/** Soft iOS-like tile gradients (icon on colorful squircle). */
const TILE_STYLES = [
  { bg: 'linear-gradient(160deg, #5AC8FA 0%, #007AFF 100%)' },
  { bg: 'linear-gradient(160deg, #64D2FF 0%, #5B9BB5 100%)' },
  { bg: 'linear-gradient(160deg, #30D158 0%, #34C759 100%)' },
  { bg: 'linear-gradient(160deg, #FF9F0A 0%, #FF9500 100%)' },
  { bg: 'linear-gradient(160deg, #BF5AF2 0%, #AF52DE 100%)' },
  { bg: 'linear-gradient(160deg, #FF6482 0%, #FF2D55 100%)' },
  { bg: 'linear-gradient(160deg, #A8C9D8 0%, #3D7A94 100%)' },
  { bg: 'linear-gradient(160deg, #FFD60A 0%, #FF9F0A 100%)' },
  { bg: 'linear-gradient(160deg, #66D4CF 0%, #00C7BE 100%)' },
  { bg: 'linear-gradient(160deg, #7D7AFF 0%, #5856D6 100%)' },
  { bg: 'linear-gradient(160deg, #FF7A45 0%, #FF6B00 100%)' },
];

export default function DashboardPage() {
  const { user, isLoading, error } = useUser();
  const dispatch = useAppDispatch();
  const profileState = useAppSelector((state) => state.profile);
  const { bookingLabel } = useBookingUrl();

  useBasicAccess();
  const { isEnabled } = useFeatureFlags();

  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  const featureVisible = (path) => {
    const flagKey = PATH_FEATURE_FLAGS[path];
    return !flagKey || isEnabled(flagKey);
  };

  const mainCards = [
    ...(canAccessPage(user, 'basic', profileState.profile)
      ? [
          { text: 'Dashboard', path: '/dashboard', icon: Dashboard },
          { text: 'Profile', path: '/profile', icon: Person },
          { text: 'Appointments', path: '/appointments', icon: Schedule },
          { text: 'Lab Results', path: '/lab-results', icon: Science },
          { text: 'Pay', path: '/checkout', icon: CreditCard },
          {
            text: bookingLabel || DEFAULT_BOOKING_LABEL,
            path: '/schedule',
            icon: Schedule,
          },
          { text: 'Consent Forms', path: '/consent-forms', icon: Description },
        ]
      : []),
    ...(canAccessPage(user, 'consultation', profileState.profile)
      ? [
          { text: 'Membership Area', path: '/membership', icon: Groups },
          { text: 'Side Effects', path: '/side-effects', icon: MedicalServices },
          { text: 'Weight Logging', path: '/weight-logging', icon: Scale },
          { text: 'Medication Tracker', path: '/medication-tracker', icon: Medication },
          { text: 'Meal Tracker', path: '/meal-tracker', icon: Restaurant },
        ]
      : []),
  ].filter((item) => item.path !== '/dashboard' && featureVisible(item.path));

  const adminCards = canAccessPage(user, 'admin', profileState.profile)
    ? [
        { text: 'User Management', path: '/admin', icon: AdminPanelSettings },
        { text: 'Invoices', path: '/admin/invoices', icon: ReceiptLong },
        { text: 'All Appointments', path: '/admin/appointments', icon: Schedule },
        { text: 'Consent Templates', path: '/admin/consent-templates', icon: Description },
        { text: 'Reschedule Requests', path: '/admin/reschedule-requests', icon: Schedule },
        { text: 'Side Effects Reports', path: '/admin/side-effects', icon: Report },
        { text: 'System Settings', path: '/admin/settings', icon: Settings },
      ].filter((item) => featureVisible(item.path))
    : [];

  if (isLoading) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="h6" sx={{ mt: 2 }}>
            Loading...
          </Typography>
        </Container>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 4 }}>
          <Alert severity="error">Error loading user: {error.message}</Alert>
        </Container>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8 }}>
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h2" component="h1" gutterBottom color="primary">
              Access Denied
            </Typography>
            <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
              Please log in to access the dashboard.
            </Typography>
            <Button
              href="/api/auth/login"
              variant="contained"
              size="large"
              startIcon={<Login />}
              sx={{ textTransform: 'none' }}
            >
              Log In
            </Button>
          </Box>
        </Container>
      </>
    );
  }

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <PageTitle
          title="Dashboard"
          subtitle={`Welcome to your dashboard, ${user.name}!`}
          showBackButton={false}
        />

        <NavPanel title="Quick Navigation" cards={mainCards} tileOffset={0} />

        {adminCards.length > 0 && (
          <NavPanel title="Admin" cards={adminCards} tileOffset={mainCards.length} />
        )}
      </Container>
    </>
  );
}

function NavPanel({ title, cards, tileOffset = 0 }) {
  if (!cards?.length) return null;

  return (
    <Box
      sx={{
        mb: 4,
        px: { xs: 2, sm: 3, md: 4 },
        py: { xs: 3, sm: 4 },
        borderRadius: '28px',
        background:
          'linear-gradient(180deg, rgba(245, 250, 252, 0.95) 0%, rgba(235, 244, 248, 0.9) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.7)',
        boxShadow:
          '0 8px 32px rgba(61, 122, 148, 0.12), inset 0 1px 0 rgba(255,255,255,0.8)',
        backdropFilter: 'blur(16px)',
      }}
    >
      <Typography
        variant="h6"
        sx={{
          mb: 3,
          color: '#3D7A94',
          fontWeight: 600,
          letterSpacing: '-0.01em',
          textAlign: { xs: 'left', sm: 'center' },
        }}
      >
        {title}
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(3, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
          gap: { xs: 2.5, sm: 3, md: 3.5 },
          justifyItems: 'center',
        }}
      >
        {cards.map((item, index) => {
          const Icon = item.icon;
          const tile = TILE_STYLES[(tileOffset + index) % TILE_STYLES.length];
          const sharedSx = {
            width: '100%',
            maxWidth: 160,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textDecoration: 'none',
            color: 'inherit',
            WebkitTapHighlightColor: 'transparent',
            '&:hover .ios-tile': {
              transform: 'scale(1.06)',
              boxShadow: '0 14px 28px rgba(0, 0, 0, 0.18)',
            },
            '&:active .ios-tile': {
              transform: 'scale(0.96)',
            },
          };

          const content = (
            <>
              <Box
                className="ios-tile"
                sx={{
                  width: { xs: 88, sm: 104, md: 120 },
                  height: { xs: 88, sm: 104, md: 120 },
                  borderRadius: '28%',
                  background: tile.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow:
                    '0 8px 20px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255,255,255,0.35)',
                  transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                }}
              >
                <Icon
                  sx={{
                    fontSize: { xs: 42, sm: 52, md: 60 },
                    color: '#ffffff',
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))',
                  }}
                />
              </Box>
              <Typography
                component="span"
                sx={{
                  mt: 1.25,
                  px: 0.5,
                  textAlign: 'center',
                  fontSize: { xs: '0.85rem', sm: '0.95rem', md: '1.05rem' },
                  fontWeight: 500,
                  lineHeight: 1.25,
                  color: '#1C1C1E',
                  letterSpacing: '-0.01em',
                  maxWidth: '100%',
                }}
              >
                {item.text}
              </Typography>
            </>
          );

          if (item.external) {
            return (
              <Box
                key={item.path}
                component="a"
                href={item.path}
                target="_blank"
                rel="noopener noreferrer"
                sx={sharedSx}
              >
                {content}
              </Box>
            );
          }

          return (
            <Box key={item.path} component={Link} href={item.path} sx={sharedSx}>
              {content}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
