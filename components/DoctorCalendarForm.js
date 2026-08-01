'use client';

import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from '@mui/material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

const emptyForm = {
  enabled: true,
  displayName: '',
  bookingUrl: '',
  eventTypeUrl: '',
  eventTypeUri: '',
  bookingLabel: '',
  apiToken: '',
};

/**
 * Shared form for a doctor's Calendly calendar (self-serve or admin editing another doctor).
 */
export default function DoctorCalendarForm({
  userId,
  defaultDisplayName = '',
  onSaved,
  submitLabel = 'Save calendar',
}) {
  const [form, setForm] = useState(emptyForm);
  const [hasApiToken, setHasApiToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      setSuccess('');
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/calendar`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load');
        if (cancelled) return;
        const c = data.calendar || {};
        setForm({
          enabled: c.enabled !== false,
          displayName: c.displayName || defaultDisplayName || '',
          bookingUrl: c.bookingUrl || '',
          eventTypeUrl: c.eventTypeUrl || '',
          eventTypeUri: c.eventTypeUri || '',
          bookingLabel: c.bookingLabel || '',
          apiToken: '',
        });
        setHasApiToken(Boolean(c.hasApiToken));
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, defaultDisplayName]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/calendar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setHasApiToken(Boolean(data.calendar?.hasApiToken));
      setForm((f) => ({ ...f, apiToken: '' }));
      setSuccess('Calendar saved.');
      onSaved?.(data.calendar);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <CircularProgress sx={{ color: accent }} />
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}
      <FormControlLabel
        control={
          <Switch
            checked={form.enabled}
            onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
          />
        }
        label="Available for patient booking"
      />
      <TextField
        label="Display name"
        value={form.displayName}
        onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
        fullWidth
        helperText="Shown to patients when choosing a doctor"
      />
      <TextField
        label="Booking URL"
        value={form.bookingUrl}
        onChange={(e) => setForm((f) => ({ ...f, bookingUrl: e.target.value }))}
        fullWidth
        placeholder="https://calendly.com/doctor/30min"
      />
      <TextField
        label="Event type URL"
        value={form.eventTypeUrl}
        onChange={(e) => setForm((f) => ({ ...f, eventTypeUrl: e.target.value }))}
        fullWidth
      />
      <TextField
        label="Event Type API URI"
        value={form.eventTypeUri}
        onChange={(e) => setForm((f) => ({ ...f, eventTypeUri: e.target.value }))}
        fullWidth
        placeholder="https://api.calendly.com/event_types/…"
        helperText="Recommended — avoids needing users:read scope"
      />
      <TextField
        label="Booking button label"
        value={form.bookingLabel}
        onChange={(e) => setForm((f) => ({ ...f, bookingLabel: e.target.value }))}
        fullWidth
      />
      <TextField
        label="Calendly API token"
        type="password"
        value={form.apiToken}
        onChange={(e) => setForm((f) => ({ ...f, apiToken: e.target.value }))}
        fullWidth
        placeholder={
          hasApiToken ? 'Leave blank to keep existing token' : 'Optional — uses org token if blank'
        }
        helperText="Optional. Falls back to the organization token in System Settings → Calendar."
      />
      <Box>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
        >
          {saving ? 'Saving…' : submitLabel}
        </Button>
      </Box>
    </Stack>
  );
}
