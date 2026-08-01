'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Add, ArrowBack, Delete } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const emptyLocation = () => ({
  id: newId('loc'),
  name: '',
  displayAddress: '',
  streetAddress: '',
  addressLocality: '',
  addressRegion: '',
  addressCountry: 'JM',
  hours: '',
  description: '',
  cid: '',
  mapUrl: '',
  enabled: true,
});

export default function ContactPageSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [locations, setLocations] = useState([]);
  const [review, setReview] = useState({
    enabled: true,
    title: '',
    linkUrl: '',
    linkLabel: '',
    qrImageUrl: '',
    helpText: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/contact');
      setLocations(
        Array.isArray(data.content?.locations) ? data.content.locations : []
      );
      setReview(
        data.content?.review || {
          enabled: true,
          title: 'Review us on Google',
          linkUrl: '',
          linkLabel: 'Leave a Review',
          qrImageUrl: '',
          helpText: '',
        }
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load contact settings',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateLocation = (index, patch) => {
    setLocations((list) =>
      list.map((loc, i) => (i === index ? { ...loc, ...patch } : loc))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await axios.put('/api/admin/settings/contact', { locations, review });
      setFeedback({ type: 'success', message: 'Contact page settings saved.' });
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
          Contact page
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Locations (Google Maps embeds), office details, and the Google review link / QR shown on
          /contact. Phone, email, and WhatsApp are under Site &amp; contact.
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

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: accentDark }}>
            Map locations
          </Typography>
          <Button
            startIcon={<Add />}
            onClick={() => setLocations((list) => [...list, emptyLocation()])}
            sx={{ textTransform: 'none', color: accentDark }}
          >
            Add location
          </Button>
        </Box>

        <Stack spacing={3} sx={{ mb: 3 }}>
          {locations.map((loc, index) => (
            <Paper
              key={loc.id}
              elevation={0}
              sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
            >
              <Stack spacing={2}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
                    Location {index + 1}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={loc.enabled !== false}
                          onChange={(e) =>
                            updateLocation(index, { enabled: e.target.checked })
                          }
                        />
                      }
                      label="Show"
                    />
                    <IconButton
                      aria-label="Remove location"
                      onClick={() =>
                        setLocations((list) => list.filter((_, i) => i !== index))
                      }
                      disabled={locations.length <= 1}
                    >
                      <Delete />
                    </IconButton>
                  </Box>
                </Box>
                <TextField
                  label="Name"
                  value={loc.name}
                  onChange={(e) => updateLocation(index, { name: e.target.value })}
                  fullWidth
                  required
                  placeholder="Kingston (Registered Office)"
                />
                <TextField
                  label="Display address"
                  value={loc.displayAddress}
                  onChange={(e) =>
                    updateLocation(index, { displayAddress: e.target.value })
                  }
                  fullWidth
                  helperText="Shown on the Contact page"
                />
                <TextField
                  label="Street address"
                  value={loc.streetAddress}
                  onChange={(e) =>
                    updateLocation(index, { streetAddress: e.target.value })
                  }
                  fullWidth
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="City / locality"
                    value={loc.addressLocality}
                    onChange={(e) =>
                      updateLocation(index, { addressLocality: e.target.value })
                    }
                    fullWidth
                  />
                  <TextField
                    label="Region"
                    value={loc.addressRegion}
                    onChange={(e) =>
                      updateLocation(index, { addressRegion: e.target.value })
                    }
                    fullWidth
                  />
                  <TextField
                    label="Country code"
                    value={loc.addressCountry}
                    onChange={(e) =>
                      updateLocation(index, { addressCountry: e.target.value })
                    }
                    fullWidth
                    placeholder="JM"
                  />
                </Stack>
                <TextField
                  label="Office hours"
                  value={loc.hours}
                  onChange={(e) => updateLocation(index, { hours: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Description"
                  value={loc.description}
                  onChange={(e) =>
                    updateLocation(index, { description: e.target.value })
                  }
                  fullWidth
                  multiline
                  minRows={2}
                />
                <TextField
                  label="Google Maps CID"
                  value={loc.cid}
                  onChange={(e) => updateLocation(index, { cid: e.target.value })}
                  fullWidth
                  helperText="Used for the embedded map iframe (maps.google.com/maps?cid=…)"
                />
                <TextField
                  label="Google Maps link"
                  value={loc.mapUrl}
                  onChange={(e) => updateLocation(index, { mapUrl: e.target.value })}
                  fullWidth
                  helperText="Full place URL opened when the map is clicked"
                />
              </Stack>
            </Paper>
          ))}
        </Stack>

        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700, color: accentDark, mb: 2 }}>
            Google review
          </Typography>
          <Stack spacing={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={review.enabled !== false}
                  onChange={(e) =>
                    setReview((r) => ({ ...r, enabled: e.target.checked }))
                  }
                />
              }
              label="Show review section"
            />
            <TextField
              label="Section title"
              value={review.title || ''}
              onChange={(e) => setReview((r) => ({ ...r, title: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Review link URL"
              value={review.linkUrl || ''}
              onChange={(e) => setReview((r) => ({ ...r, linkUrl: e.target.value }))}
              fullWidth
              placeholder="https://g.page/r/…/review"
            />
            <TextField
              label="Link label"
              value={review.linkLabel || ''}
              onChange={(e) =>
                setReview((r) => ({ ...r, linkLabel: e.target.value }))
              }
              fullWidth
            />
            <TextField
              label="QR code image URL"
              value={review.qrImageUrl || ''}
              onChange={(e) =>
                setReview((r) => ({ ...r, qrImageUrl: e.target.value }))
              }
              fullWidth
              helperText="Path under /public or full URL (e.g. /images/serenity review qr code.webp)"
            />
            <TextField
              label="Help text"
              value={review.helpText || ''}
              onChange={(e) =>
                setReview((r) => ({ ...r, helpText: e.target.value }))
              }
              fullWidth
              multiline
              minRows={2}
            />
          </Stack>
        </Paper>

        <Box sx={{ mt: 3 }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            sx={{
              textTransform: 'none',
              bgcolor: accent,
              '&:hover': { bgcolor: accentDark },
            }}
          >
            {saving ? <CircularProgress size={18} /> : 'Save contact page'}
          </Button>
          <Button
            component={Link}
            href="/contact"
            target="_blank"
            sx={{ ml: 1, textTransform: 'none', color: accentDark }}
          >
            Open Contact page
          </Button>
        </Box>
      </Container>
    </>
  );
}
