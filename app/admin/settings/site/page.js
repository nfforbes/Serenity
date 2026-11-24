'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import { invalidateSiteBrandingCache } from '../../../../hooks/useSiteBranding';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography,
  Paper,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function SiteBrandingSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [tagline, setTagline] = useState('');
  const [footerBlurb, setFooterBlurb] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/site');
      setPhone(data.config?.phone || '');
      setWhatsapp(data.config?.whatsapp || '');
      setEmail(data.config?.email || '');
      setAddress(data.config?.address || '');
      setTagline(data.config?.tagline || '');
      setFooterBlurb(data.config?.footerBlurb || '');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load site settings',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await axios.put('/api/admin/settings/site', {
        phone,
        whatsapp,
        email,
        address,
        tagline,
        footerBlurb,
      });
      invalidateSiteBrandingCache();
      setFeedback({ type: 'success', message: 'Site & contact settings saved.' });
      await load();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to save',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
          <CircularProgress sx={{ color: accent }} />
        </Box>
      </>
    );
  }

  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Button
          component={Link}
          href="/admin/settings"
          startIcon={<ArrowBack />}
          sx={{ mb: 2, textTransform: 'none', color: accentDark }}
        >
          System Settings
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, color: accentDark }}>
          Site & contact
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Contact details, tagline, and footer copy used across the public site (footer, WhatsApp
          button, contact page, and home hero).
        </Typography>

        {feedback && (
          <Alert
            severity={feedback.type}
            sx={{ mb: 3 }}
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        )}

        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Stack spacing={2.5}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
              Contact
            </Typography>
            <TextField
              label="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              fullWidth
              helperText="Shown in the footer and contact page (e.g. +1 (876) 290-3659)"
            />
            <TextField
              label="WhatsApp number"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              fullWidth
              helperText="Digits for wa.me (e.g. 18762903659). Falls back to phone if blank."
            />
            <TextField
              label="Contact email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
              required
              type="email"
            />
            <TextField
              label="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              fullWidth
              multiline
              minRows={2}
              helperText="Shown in the footer (e.g. Kingston, Jamaica)"
            />

            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark, pt: 1 }}>
              Branding copy
            </Typography>
            <TextField
              label="Tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              fullWidth
              helperText="Home hero tagline under the main CTA"
            />
            <TextField
              label="Footer description"
              value={footerBlurb}
              onChange={(e) => setFooterBlurb(e.target.value)}
              fullWidth
              multiline
              minRows={3}
              helperText="Paragraph under the Serenitì wordmark in the site footer"
            />

            <Box>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving || !email.trim()}
                sx={{
                  textTransform: 'none',
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {saving ? <CircularProgress size={18} /> : 'Save site settings'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </>
  );
}
