'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '../../components/Header';
import { useBasicAccess } from '../../hooks/useAccessControl';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  CalendarMonth,
  OpenInNew,
  EventBusy,
  Videocam,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-US', {
      timeZone: 'America/Jamaica',
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function statusColor(status) {
  switch (status) {
    case 'scheduled':
      return 'primary';
    case 'canceled':
      return 'default';
    case 'completed':
      return 'success';
    case 'no_show':
      return 'warning';
    default:
      return 'default';
  }
}

export default function AppointmentsPage() {
  useBasicAccess();
  const [loading, setLoading] = useState(true);
  const [upcoming, setUpcoming] = useState([]);
  const [history, setHistory] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/appointments');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setUpcoming(data.upcoming || []);
      setHistory(data.history || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (appt) => {
    if (!window.confirm('Cancel this appointment?')) return;
    setCancelingId(appt.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/appointments/${appt.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Canceled by patient' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancel failed');
      setFeedback({
        type: data.calendlyCanceled ? 'success' : 'warning',
        message: data.message || 'Appointment canceled',
      });
      if (!data.calendlyCanceled && (data.cancelUrl || appt.cancelUrl)) {
        // Offer Calendly cancel page as fallback
      }
      await load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, color: accentDark }}>
          My Appointments
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Upcoming visits, join links, and history.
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

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: accent }} />
          </Box>
        ) : (
          <Stack spacing={4}>
            <Box>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Upcoming
              </Typography>
              {upcoming.length === 0 ? (
                <Paper
                  elevation={0}
                  sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
                >
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    No upcoming appointments.
                  </Typography>
                  <Button
                    component={Link}
                    href="/schedule"
                    variant="contained"
                    startIcon={<CalendarMonth />}
                    sx={{
                      textTransform: 'none',
                      bgcolor: accent,
                      '&:hover': { bgcolor: accentDark },
                    }}
                  >
                    Book an appointment
                  </Button>
                </Paper>
              ) : (
                <Stack spacing={2}>
                  {upcoming.map((appt) => (
                    <Paper
                      key={appt.id}
                      elevation={0}
                      sx={{ p: 2.5, border: '1px solid rgba(91, 155, 181, 0.25)' }}
                    >
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <Typography variant="subtitle1" fontWeight={600}>
                              {appt.eventTypeName || appt.providerName || 'Appointment'}
                            </Typography>
                            <Chip
                              size="small"
                              label={appt.status}
                              color={statusColor(appt.status)}
                            />
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            {formatWhen(appt.startTime)}
                            {appt.providerName ? ` · ${appt.providerName}` : ''}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          {appt.meetingUrl && (
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<Videocam />}
                              href={appt.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{
                                textTransform: 'none',
                                bgcolor: accent,
                                '&:hover': { bgcolor: accentDark },
                              }}
                            >
                              Join
                            </Button>
                          )}
                          {appt.rescheduleUrl && (
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<OpenInNew />}
                              href={appt.rescheduleUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{ textTransform: 'none' }}
                            >
                              Reschedule
                            </Button>
                          )}
                          <Button
                            size="small"
                            color="inherit"
                            startIcon={<EventBusy />}
                            disabled={cancelingId === appt.id}
                            onClick={() => handleCancel(appt)}
                            sx={{ textTransform: 'none' }}
                          >
                            {cancelingId === appt.id ? 'Canceling…' : 'Cancel'}
                          </Button>
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>

            <Divider />

            <Box>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                History
              </Typography>
              {history.length === 0 ? (
                <Typography color="text.secondary">No past appointments yet.</Typography>
              ) : (
                <Stack spacing={1.5}>
                  {history.map((appt) => (
                    <Paper
                      key={appt.id}
                      elevation={0}
                      sx={{ p: 2, border: '1px solid rgba(0,0,0,0.08)' }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <Typography variant="body1" fontWeight={500}>
                          {appt.eventTypeName || appt.providerName || 'Appointment'}
                        </Typography>
                        <Chip
                          size="small"
                          label={appt.status}
                          color={statusColor(appt.status)}
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {formatWhen(appt.startTime)}
                      </Typography>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}
      </Container>
    </>
  );
}
