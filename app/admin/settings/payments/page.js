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
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
  Paper,
} from '@mui/material';
import { ArrowBack, ContentCopy } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function PaymentsSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [environment, setEnvironment] = useState('test');
  const [storeId, setStoreId] = useState('');
  const [sharedSecret, setSharedSecret] = useState('');
  const [hasSharedSecret, setHasSharedSecret] = useState(false);
  const [currency, setCurrency] = useState('840');
  const [timezone, setTimezone] = useState('America/Jamaica');
  const [gatewayUrl, setGatewayUrl] = useState('');
  const [urls, setUrls] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/payments');
      const c = data.config || {};
      setEnabled(Boolean(c.enabled));
      setEnvironment(c.environment || 'test');
      setStoreId(c.storeId || '');
      setSharedSecret('');
      setHasSharedSecret(Boolean(c.hasSharedSecret));
      setCurrency(c.currency || '840');
      setTimezone(c.timezone || 'America/Jamaica');
      setGatewayUrl(c.gatewayUrl || '');
      setUrls({
        success: c.responseSuccessUrl,
        fail: c.responseFailUrl,
        notification: c.transactionNotificationUrl,
      });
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

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await axios.put('/api/admin/settings/payments', {
        enabled,
        environment,
        storeId,
        sharedSecret,
        currency,
        timezone,
        gatewayUrl:
          gatewayUrl ||
          (environment === 'production'
            ? 'https://www.ipg-online.com/connect/gateway/processing'
            : 'https://test.ipg-online.com/connect/gateway/processing'),
      });
      setFeedback({ type: 'success', message: 'Payment settings saved.' });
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

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ type: 'success', message: 'Copied.' });
    } catch {
      setFeedback({ type: 'error', message: 'Could not copy' });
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
          Payments
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Scotiabank Fiserv IPG Connect (Hosted Payment Page). Use sandbox Store ID and
          Shared Secret from Scotia for certification, then switch to production.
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
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)', mb: 3 }}
        >
          <Stack spacing={2.5}>
            <FormControlLabel
              control={
                <Switch
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
              }
              label="Enable online credit card checkout"
            />

            <FormControl fullWidth>
              <InputLabel id="env-label">Environment</InputLabel>
              <Select
                labelId="env-label"
                label="Environment"
                value={environment}
                onChange={(e) => {
                  const env = e.target.value;
                  setEnvironment(env);
                  setGatewayUrl(
                    env === 'production'
                      ? 'https://www.ipg-online.com/connect/gateway/processing'
                      : 'https://test.ipg-online.com/connect/gateway/processing'
                  );
                }}
              >
                <MenuItem value="test">Sandbox / Test</MenuItem>
                <MenuItem value="production">Production</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label="Store ID"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              fullWidth
              required
              helperText="From Scotia HPP credentials (storename)"
            />

            <TextField
              label="Shared secret"
              type="password"
              value={sharedSecret}
              onChange={(e) => setSharedSecret(e.target.value)}
              fullWidth
              placeholder={
                hasSharedSecret ? 'Leave blank to keep existing secret' : 'Required'
              }
              helperText="Never share publicly. Used only server-side for hashExtended."
            />

            <TextField
              label="Currency (ISO numeric)"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              fullWidth
              helperText="Scotia test letter specifies 840 (USD). JMD is 388."
            />

            <TextField
              label="Timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              fullWidth
              helperText="IANA timezone, e.g. America/Jamaica"
            />

            <TextField
              label="Gateway URL"
              value={gatewayUrl}
              onChange={(e) => setGatewayUrl(e.target.value)}
              fullWidth
            />

            <Box>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving || !storeId.trim()}
                sx={{
                  textTransform: 'none',
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {saving ? <CircularProgress size={18} /> : 'Save payment settings'}
              </Button>
            </Box>
          </Stack>
        </Paper>

        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Typography variant="h6" sx={{ mb: 1, color: accentDark }}>
            Callback URLs
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Configure these in the Virtual Terminal if required. They are also sent on
            each transaction.
          </Typography>
          {[
            ['Success', urls.success],
            ['Fail', urls.fail],
            ['Notification', urls.notification],
          ].map(([label, url]) =>
            url ? (
              <Stack
                key={label}
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ mb: 1 }}
              >
                <Typography variant="body2" sx={{ minWidth: 100 }}>
                  {label}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ flex: 1, wordBreak: 'break-all' }}
                >
                  {url}
                </Typography>
                <Button
                  size="small"
                  startIcon={<ContentCopy />}
                  onClick={() => copy(url)}
                  sx={{ textTransform: 'none' }}
                >
                  Copy
                </Button>
              </Stack>
            ) : null
          )}
          <Alert severity="info" sx={{ mt: 2 }}>
            Test cards (sandbox): MC 5204740000002745, VISA 4147463011110083 — any CVV,
            future expiry. Auth password if asked: Secret33.
          </Alert>
        </Paper>
      </Container>
    </>
  );
}
