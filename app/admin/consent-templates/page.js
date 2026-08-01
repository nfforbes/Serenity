'use client';

import Header from '../../../components/Header';
import AdminConsentTemplates from '../../../components/AdminConsentTemplates';
import { useAdminAccess } from '../../../hooks/useAccessControl';
import { Box, Container } from '@mui/material';

export default function ConsentTemplatesPage() {
  useAdminAccess();

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ mt: 3, mb: 4 }}>
        <Box>
          <AdminConsentTemplates />
        </Box>
      </Container>
    </>
  );
}
