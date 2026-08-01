'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Header from '../../../components/Header';
import { useAdminAccess } from '../../../hooks/useAccessControl';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
  Button,
} from '@mui/material';
import { CloudDownload, Refresh } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

const FILTERS = [
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'canceled', label: 'Canceled' },
  { id: 'no_show', label: 'No-shows' },
  { id: 'history', label: 'History' },
  { id: 'all', label: 'All' },
];

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-US', {
      timeZone: 'America/Jamaica',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AdminAppointmentsPage() {
  useAdminAccess();
  const [filter, setFilter] = useState('upcoming');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const didInitialSync = useRef(false);

  const load = useCallback(
    async ({ sync = false } = {}) => {
      setLoading(true);
      setError(null);
      if (sync) setSyncing(true);
      try {
        const qs = new URLSearchParams({ filter });
        if (sync) qs.set('sync', '1');
        const res = await fetch(`/api/admin/appointments?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load');
        setAppointments(data.appointments || []);
        if (sync) {
          if (data.sync?.error) {
            setInfo(null);
            setError(`Calendly sync: ${data.sync.error}`);
          } else if (data.sync) {
            setInfo(
              `Synced ${data.sync.upserted || 0} booking(s) from Calendly (${data.sync.events || 0} events).`
            );
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    const sync = !didInitialSync.current;
    if (sync) didInitialSync.current = true;
    load({ sync });
  }, [load]);

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          spacing={2}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
              Appointments
            </Typography>
            <Typography color="text.secondary">
              Calendly-synced visits across patients. Use Sync if a booking is missing.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              startIcon={syncing ? <CircularProgress size={16} /> : <CloudDownload />}
              onClick={() => load({ sync: true })}
              disabled={loading || syncing}
              sx={{ textTransform: 'none', color: accentDark }}
            >
              Sync from Calendly
            </Button>
            <Button
              startIcon={<Refresh />}
              onClick={() => load({ sync: false })}
              disabled={loading || syncing}
              sx={{ textTransform: 'none', color: accentDark }}
            >
              Refresh
            </Button>
          </Stack>
        </Stack>

        <Tabs
          value={filter}
          onChange={(_, v) => setFilter(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
        >
          {FILTERS.map((f) => (
            <Tab key={f.id} value={f.id} label={f.label} sx={{ textTransform: 'none' }} />
          ))}
        </Tabs>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {info && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setInfo(null)}>
            {info}
          </Alert>
        )}

        {loading ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              py: 8,
              gap: 2,
            }}
          >
            <CircularProgress sx={{ color: accent }} />
            {syncing && (
              <Typography color="text.secondary">Syncing from Calendly…</Typography>
            )}
          </Box>
        ) : appointments.length === 0 ? (
          <Paper
            elevation={0}
            sx={{ p: 4, textAlign: 'center', border: '1px solid rgba(91,155,181,0.25)' }}
          >
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              No appointments in this view.
            </Typography>
            <Button
              variant="outlined"
              startIcon={<CloudDownload />}
              onClick={() => load({ sync: true })}
              sx={{ textTransform: 'none' }}
            >
              Sync from Calendly
            </Button>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {appointments.map((appt) => (
              <Paper
                key={appt.id}
                elevation={0}
                sx={{ p: 2.5, border: '1px solid rgba(91, 155, 181, 0.2)' }}
              >
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  justifyContent="space-between"
                  spacing={1}
                >
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <Typography fontWeight={600}>
                        {appt.patientName || appt.patientEmail || 'Unknown patient'}
                      </Typography>
                      <Chip size="small" label={appt.status} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {formatWhen(appt.startTime)}
                      {appt.eventTypeName ? ` · ${appt.eventTypeName}` : ''}
                      {appt.providerName ? ` · ${appt.providerName}` : ''}
                    </Typography>
                    {appt.patientEmail && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {appt.patientEmail}
                      </Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={1}>
                    {appt.status === 'scheduled' && (
                      <Button
                        size="small"
                        onClick={async () => {
                          try {
                            await fetch(`/api/admin/appointments/${appt.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'no_show' }),
                            });
                            load({ sync: false });
                          } catch {
                            /* ignore */
                          }
                        }}
                        sx={{ textTransform: 'none' }}
                      >
                        Mark no-show
                      </Button>
                    )}
                    {appt.meetingUrl && (
                      <Button
                        size="small"
                        href={appt.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ textTransform: 'none' }}
                      >
                        Join link
                      </Button>
                    )}
                    {appt.patientId && (
                      <Button
                        size="small"
                        component={Link}
                        href={`/admin/user/${encodeURIComponent(appt.patientId)}`}
                        sx={{ textTransform: 'none' }}
                      >
                        Patient
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Container>
    </>
  );
}
