'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import { invalidateFeatureFlagsCache } from '../../../../hooks/useFeatureFlags';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { ArrowBack, Tune } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function FeatureTogglesSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [defs, setDefs] = useState([]);
  const [flags, setFlags] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/features');
      setDefs(data.defs || []);
      setFlags(data.flags || {});
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = (key) => (event) => {
    setFlags((prev) => ({ ...prev, [key]: event.target.checked }));
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const { data } = await axios.put('/api/admin/settings/features', { flags });
      setFlags(data.flags || flags);
      invalidateFeatureFlagsCache();
      setFeedback({ type: 'success', message: 'Feature toggles saved.' });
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
          Back to settings
        </Button>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Tune sx={{ color: accent }} />
          <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
            Feature toggles
          </Typography>
        </Box>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Turn portal modules on or off. Disabled features are hidden from navigation and blocked
          if opened by URL.
        </Typography>

        {feedback && (
          <Alert severity={feedback.type} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        )}

        <Paper
          elevation={0}
          sx={{ p: 2, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Stack divider={<Divider flexItem />} spacing={0}>
            {defs.map((def) => (
              <Box
                key={def.key}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                  py: 1.5,
                  px: 1,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, color: accentDark }}>
                    {def.label}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {def.description}
                  </Typography>
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={flags[def.key] !== false}
                      onChange={handleToggle(def.key)}
                      color="primary"
                    />
                  }
                  label={flags[def.key] !== false ? 'On' : 'Off'}
                  labelPlacement="start"
                  sx={{ m: 0, flexShrink: 0 }}
                />
              </Box>
            ))}
          </Stack>
        </Paper>

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            sx={{
              textTransform: 'none',
              backgroundColor: accent,
              '&:hover': { backgroundColor: accentDark },
            }}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Box>
      </Container>
    </>
  );
}
