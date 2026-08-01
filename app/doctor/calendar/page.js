'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../../../components/Header';
import DoctorCalendarForm from '../../../components/DoctorCalendarForm';
import { hasAnyRole, rolesFromAuth0User } from '../../../lib/roles';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import Link from 'next/link';

const accentDark = '#3D7A94';

function sessionRoles(user) {
  return user?.roles || user?.groups || rolesFromAuth0User(user) || [];
}

/**
 * Doctors configure their own Calendly calendar here.
 * Admins can also open this for themselves if they have the Doctor role;
 * to edit another doctor they use User Management.
 */
export default function DoctorMyCalendarPage() {
  const { user, isLoading } = useUser();
  const router = useRouter();
  const roles = sessionRoles(user);
  const isDoctor = hasAnyRole(roles, ['Doctor']);
  const isAdmin = hasAnyRole(roles, ['Admin']);

  useEffect(() => {
    if (!isLoading && user && !isDoctor && !isAdmin) {
      router.push('/unauthorized');
    }
  }, [user, isLoading, isDoctor, isAdmin, router]);

  if (isLoading || !user) {
    return (
      <>
        <Header />
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
          <CircularProgress />
        </Box>
      </>
    );
  }

  if (!isDoctor) {
    return (
      <>
        <Header />
        <Container maxWidth="sm" sx={{ py: 6 }}>
          <Alert severity="info">
            Only users with the Doctor role have a personal booking calendar. Admins can configure
            any doctor under{' '}
            <Button component={Link} href="/admin" size="small" sx={{ textTransform: 'none' }}>
              User Management
            </Button>
            .
          </Alert>
        </Container>
      </>
    );
  }

  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Button
          component={Link}
          href="/dashboard"
          startIcon={<ArrowBack />}
          sx={{ mb: 2, textTransform: 'none', color: accentDark }}
        >
          Dashboard
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark, mb: 0.5 }}>
          My Calendar
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Set up your Calendly booking details. Patients who choose you on Schedule will use this
          calendar. Leave fields blank to use the clinic defaults from System Settings.
        </Typography>
        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <DoctorCalendarForm
            userId={user.sub}
            defaultDisplayName={user.name || ''}
            submitLabel="Save my calendar"
          />
        </Paper>
      </Container>
    </>
  );
}
