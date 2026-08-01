'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function InviteEmailSettingsPage() {
  useAdminAccess();
  const { user, isLoading: authLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [subject, setSubject] = useState('');
  const [fromName, setFromName] = useState('');
  const [htmlBody, setHtmlBody] = useState('');
  const [testTo, setTestTo] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/invite-email');
      setSubject(data.template?.subject || '');
      setFromName(data.template?.fromName || '');
      setHtmlBody(data.template?.htmlBody || '');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load template',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (user?.email && !testTo) setTestTo(user.email);
  }, [user, testTo]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await axios.put('/api/admin/settings/invite-email', {
        subject,
        fromName,
        htmlBody,
      });
      setFeedback({ type: 'success', message: 'Invite email template saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to save',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testTo) return;
    setTesting(true);
    setFeedback(null);
    try {
      await axios.post('/api/admin/settings/invite-email', {
        to: testTo,
        draft: { subject, fromName, htmlBody },
      });
      setFeedback({ type: 'success', message: `Test invite email sent to ${testTo}` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to send test email',
      });
    } finally {
      setTesting(false);
    }
  };

  if (authLoading || loading) {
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
          Invite email
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Template used when inviting users from User Management. Placeholders:{' '}
          <code>{'{{inviteLink}}'}</code>, <code>{'{{email}}'}</code>,{' '}
          <code>{'{{inviterName}}'}</code>.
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
          <Stack spacing={2}>
            <TextField
              label="From name"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              fullWidth
              required
            />
            <TextField
              label="HTML body"
              value={htmlBody}
              onChange={(e) => setHtmlBody(e.target.value)}
              fullWidth
              required
              multiline
              minRows={12}
            />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving || !subject.trim() || !htmlBody.trim()}
                sx={{
                  textTransform: 'none',
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {saving ? <CircularProgress size={18} /> : 'Save template'}
              </Button>
            </Box>
            <DividerLike />
            <Typography variant="subtitle2" sx={{ color: accentDark }}>
              Send a test
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <TextField
                size="small"
                label="Test recipient"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                sx={{ flex: 1, minWidth: 220 }}
              />
              <Button
                variant="outlined"
                onClick={handleTest}
                disabled={testing || !testTo}
                sx={{ textTransform: 'none', borderColor: accent, color: accentDark }}
              >
                {testing ? <CircularProgress size={18} /> : 'Send test'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </>
  );
}

function DividerLike() {
  return <Box sx={{ borderTop: '1px solid rgba(91, 155, 181, 0.2)', my: 1 }} />;
}
