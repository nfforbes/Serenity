'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../../../components/Header';
import DoctorProfileForm from '../../../components/DoctorProfileForm';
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

export default function DoctorProfilePage() {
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
            Only users with the Doctor role can publish a public doctor page. Admins can manage
            doctor roles under User Management.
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
          My public profile
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Photo, credentials, social and media links appear on your page under About → Our Doctors.
          Publish when ready — your URL will be /about/doctors/your-slug.
        </Typography>
        <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}>
          <DoctorProfileForm />
        </Paper>
      </Container>
    </>
  );
}
