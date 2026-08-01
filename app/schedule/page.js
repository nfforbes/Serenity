'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../../components/Header';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { completeSchedule, checkAppointmentConfig } from '../../store/slices/appointmentSlice';
import { useScheduleRedirect } from '../../hooks/useScheduleProtection';
import {
  Container,
  Typography,
  Paper,
  Box,
  Alert,
  CircularProgress,
  Button,
  Stack,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { CalendarToday, AccessTime, ChevronLeft, ChevronRight } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function startOfLocalDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function sameLocalDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDayLabel(d) {
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeLabel(iso, timeZone) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timeZone || undefined,
  });
}

export default function Schedule() {
  const { user, isLoading, error } = useUser();
  const [mounted, setMounted] = useState(false);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const router = useRouter();
  const dispatch = useAppDispatch();

  const scheduleCompleted = useAppSelector((state) => state.appointment.isScheduleCompleted);
  const isScheduled = useAppSelector((state) => state.user.isScheduled);

  const [weekStart, setWeekStart] = useState(() => startOfLocalDay(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => startOfLocalDay(new Date()));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [bookSuccess, setBookSuccess] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [appointmentTypes, setAppointmentTypes] = useState([]);
  const [selectedAppointmentTypeId, setSelectedAppointmentTypeId] = useState('');
  const [allowOrgFallback, setAllowOrgFallback] = useState(false);
  const [orgLabel, setOrgLabel] = useState('Clinic calendar');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const timezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Jamaica';
    } catch {
      return 'America/Jamaica';
    }
  }, []);

  useScheduleRedirect();

  useEffect(() => {
    setMounted(true);
    setWeekStart(startOfLocalDay(new Date()));
    setSelectedDay(startOfLocalDay(new Date()));
    if (scheduleCompleted || isScheduled) {
      router.push('/dashboard');
    }
  }, [router, scheduleCompleted, isScheduled]);

  useEffect(() => {
    if (!mounted || !user) return;
    setLoadingSchedule(true);
    dispatch(checkAppointmentConfig());
    const t = setTimeout(() => setLoadingSchedule(false), 400);
    return () => clearTimeout(t);
  }, [mounted, user, dispatch]);

  useEffect(() => {
    if (!mounted || !user) return;
    let cancelled = false;
    (async () => {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const res = await fetch('/api/schedule/doctors', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load doctors');
        if (cancelled) return;
        const list = Array.isArray(data.doctors) ? data.doctors : [];
        const types = Array.isArray(data.appointmentTypes) ? data.appointmentTypes : [];
        setDoctors(list);
        setAppointmentTypes(types);
        setAllowOrgFallback(Boolean(data.allowOrgFallback));
        setOrgLabel(data.orgLabel || 'Clinic calendar');
        if (types.length === 1) {
          setSelectedAppointmentTypeId(types[0].id);
        } else if (types.length > 0) {
          setSelectedAppointmentTypeId((prev) =>
            types.some((t) => t.id === prev) ? prev : ''
          );
        } else {
          setSelectedAppointmentTypeId('');
        }
        if (list.length === 1) {
          setSelectedDoctorId(list[0].doctorId);
        } else if (list.length === 0 && data.allowOrgFallback) {
          setSelectedDoctorId('');
        }
      } catch (err) {
        if (!cancelled) setDoctorsError(err.message);
      } finally {
        if (!cancelled) setDoctorsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mounted, user]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const loadAvailability = useCallback(async () => {
    if (doctorsLoading) return;
    if (appointmentTypes.length === 0) {
      setSlots([]);
      setSlotsError(
        'No appointment types are available yet. Ask an admin to configure them under System Settings → Calendar.'
      );
      return;
    }
    if (appointmentTypes.length > 0 && !selectedAppointmentTypeId) {
      setSlots([]);
      setSlotsError('Select an appointment type to see available times.');
      return;
    }
    if (doctors.length > 0 && !selectedDoctorId) {
      setSlots([]);
      setSlotsError('Select a doctor to see available times.');
      return;
    }
    if (doctors.length === 0 && !allowOrgFallback) {
      setSlots([]);
      setSlotsError(
        'No doctor calendars are configured for booking yet. Ask an admin to set a calendar on a Doctor user.'
      );
      return;
    }

    setSlotsLoading(true);
    setSlotsError('');
    setSelectedSlot(null);
    try {
      const start = weekStart.toISOString();
      const end = addDays(weekStart, 7).toISOString();
      const qs = new URLSearchParams({
        start,
        end,
      });
      if (selectedDoctorId) qs.set('doctorId', selectedDoctorId);
      if (selectedAppointmentTypeId) {
        qs.set('appointmentTypeId', selectedAppointmentTypeId);
      }
      const res = await fetch(`/api/schedule/availability?${qs.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load availability');
      setSlots(Array.isArray(data.slots) ? data.slots : []);
    } catch (err) {
      setSlots([]);
      setSlotsError(err.message);
    } finally {
      setSlotsLoading(false);
    }
  }, [
    weekStart,
    selectedDoctorId,
    selectedAppointmentTypeId,
    appointmentTypes,
    doctors,
    doctorsLoading,
    allowOrgFallback,
  ]);

  useEffect(() => {
    if (!mounted || !user || isScheduled || scheduleCompleted || doctorsLoading) return;
    loadAvailability();
  }, [mounted, user, isScheduled, scheduleCompleted, loadAvailability, doctorsLoading]);

  const daySlots = useMemo(() => {
    return slots
      .filter((s) => sameLocalDay(new Date(s.startTime), selectedDay))
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [slots, selectedDay]);

  const handleBook = async () => {
    if (!selectedSlot?.startTime) return;
    if (appointmentTypes.length > 0 && !selectedAppointmentTypeId) {
      setBookError('Select an appointment type before booking.');
      return;
    }
    if (doctors.length > 0 && !selectedDoctorId) {
      setBookError('Select a doctor before booking.');
      return;
    }
    setBooking(true);
    setBookError('');
    try {
      const res = await fetch('/api/schedule/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startTime: selectedSlot.startTime,
          timezone,
          doctorId: selectedDoctorId || null,
          appointmentTypeId: selectedAppointmentTypeId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');

      setBookSuccess(true);
      dispatch(
        completeSchedule({
          source: 'calendly_api',
          startTime: selectedSlot.startTime,
          appointment: data.appointment,
        })
      );
      setTimeout(() => router.push('/dashboard'), 1500);
    } catch (err) {
      setBookError(err.message);
    } finally {
      setBooking(false);
    }
  };

  if (!mounted || isLoading || loadingSchedule) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8, textAlign: 'center' }}>
          <CircularProgress sx={{ color: accent }} />
          <Typography variant="h6" sx={{ mt: 2 }}>
            Loading schedule...
          </Typography>
        </Container>
      </>
    );
  }

  if (isScheduled || scheduleCompleted || bookSuccess) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8, textAlign: 'center' }}>
          {bookSuccess ? (
            <Alert severity="success" sx={{ mb: 2, textAlign: 'left' }}>
              Appointment booked. Redirecting to the dashboard…
            </Alert>
          ) : null}
          <CircularProgress sx={{ color: accent }} />
          <Typography variant="h6" sx={{ mt: 2 }}>
            {bookSuccess
              ? 'Booking confirmed…'
              : 'You already have an appointment scheduled. Redirecting…'}
          </Typography>
        </Container>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8 }}>
          <Alert severity="error">Error loading schedule: {error.message}</Alert>
        </Container>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <Container maxWidth="md" sx={{ mt: 8 }}>
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h2" component="h1" gutterBottom color="primary">
              Access Denied
            </Typography>
            <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
              Please log in to access the appointment scheduling system.
            </Typography>
          </Box>
        </Container>
      </>
    );
  }

  const today = startOfLocalDay(new Date());
  const canGoPrev = weekStart > today;

  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700, color: accentDark }}>
            Schedule Appointment
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            Choose an appointment type and available time for your visit.
          </Typography>
        </Box>

        <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(91,155,181,0.25)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <CalendarToday sx={{ fontSize: 28, mr: 1.5, color: accent }} />
            <Typography variant="h6" color="primary" sx={{ fontWeight: 600 }}>
              Available times
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Pick a day and time below. Your side menu stays available so you can leave anytime.
          </Typography>
        </Paper>

        {doctorsError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setDoctorsError('')}>
            {doctorsError}
          </Alert>
        )}
        {slotsError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSlotsError('')}>
            {slotsError}
          </Alert>
        )}
        {bookError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setBookError('')}>
            {bookError}
          </Alert>
        )}

        <Paper elevation={0} sx={{ p: 2.5, mb: 2, border: '1px solid rgba(91,155,181,0.25)' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark, mb: 1.5 }}>
            Appointment type
          </Typography>
          {doctorsLoading ? (
            <CircularProgress size={24} sx={{ color: accent }} />
          ) : appointmentTypes.length > 0 ? (
            <FormControl fullWidth size="small">
              <InputLabel id="appointment-type-label">Type</InputLabel>
              <Select
                labelId="appointment-type-label"
                label="Type"
                value={selectedAppointmentTypeId}
                onChange={(e) => {
                  setSelectedAppointmentTypeId(e.target.value);
                  setSelectedSlot(null);
                  setSlots([]);
                }}
              >
                {appointmentTypes.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.name}
                    {t.durationMinutes ? ` (${t.durationMinutes} min)` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <Alert severity="warning">
              No appointment types are configured yet. An admin can add them under System Settings →
              Calendar.
            </Alert>
          )}
        </Paper>

        <Paper elevation={0} sx={{ p: 2.5, mb: 2, border: '1px solid rgba(91,155,181,0.25)' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark, mb: 1.5 }}>
            Choose a doctor
          </Typography>
          {doctorsLoading ? (
            <CircularProgress size={24} sx={{ color: accent }} />
          ) : doctors.length > 0 ? (
            <FormControl fullWidth size="small">
              <InputLabel id="doctor-select-label">Doctor</InputLabel>
              <Select
                labelId="doctor-select-label"
                label="Doctor"
                value={selectedDoctorId}
                onChange={(e) => {
                  setSelectedDoctorId(e.target.value);
                  setSelectedSlot(null);
                  setSlots([]);
                }}
              >
                {doctors.map((d) => (
                  <MenuItem key={d.doctorId} value={d.doctorId}>
                    {d.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : allowOrgFallback ? (
            <Alert severity="info">
              Using the clinic calendar ({orgLabel}). Admins can attach calendars to each Doctor
              under User Management.
            </Alert>
          ) : (
            <Alert severity="warning">
              No bookable doctor calendars are configured yet.
            </Alert>
          )}
        </Paper>

        <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(91,155,181,0.25)' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <Button
              startIcon={<ChevronLeft />}
              disabled={!canGoPrev || slotsLoading}
              onClick={() => {
                const next = addDays(weekStart, -7);
                const clamped = next < today ? today : next;
                setWeekStart(clamped);
                setSelectedDay(clamped);
              }}
              sx={{ textTransform: 'none' }}
            >
              Previous
            </Button>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark }}>
              {formatDayLabel(weekStart)} – {formatDayLabel(addDays(weekStart, 6))}
            </Typography>
            <Button
              endIcon={<ChevronRight />}
              disabled={slotsLoading}
              onClick={() => {
                const next = addDays(weekStart, 7);
                setWeekStart(next);
                setSelectedDay(next);
              }}
              sx={{ textTransform: 'none' }}
            >
              Next
            </Button>
          </Box>

          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 3 }}>
            {weekDays.map((day) => {
              const count = slots.filter((s) =>
                sameLocalDay(new Date(s.startTime), day)
              ).length;
              const selected = sameLocalDay(day, selectedDay);
              const past = day < today;
              return (
                <Chip
                  key={day.toISOString()}
                  label={`${formatDayLabel(day)}${count ? ` (${count})` : ''}`}
                  onClick={() => !past && setSelectedDay(day)}
                  disabled={past}
                  clickable={!past}
                  sx={{
                    fontWeight: selected ? 700 : 500,
                    bgcolor: selected ? accent : '#F5FAFC',
                    color: selected ? '#fff' : accentDark,
                    border: selected ? 'none' : '1px solid rgba(91,155,181,0.35)',
                    '&:hover': {
                      bgcolor: selected ? accentDark : 'rgba(91,155,181,0.12)',
                    },
                  }}
                />
              );
            })}
          </Stack>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <AccessTime sx={{ color: accent }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark }}>
              Times for {formatDayLabel(selectedDay)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ({timezone})
            </Typography>
          </Box>

          {slotsLoading ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <CircularProgress sx={{ color: accent }} size={32} />
            </Box>
          ) : daySlots.length === 0 ? (
            <Alert severity="info">No open times on this day. Try another day.</Alert>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  sm: 'repeat(3, 1fr)',
                  md: 'repeat(4, 1fr)',
                },
                gap: 1.25,
              }}
            >
              {daySlots.map((slot) => {
                const selected = selectedSlot?.startTime === slot.startTime;
                return (
                  <Button
                    key={slot.startTime}
                    variant={selected ? 'contained' : 'outlined'}
                    onClick={() => setSelectedSlot(slot)}
                    sx={{
                      textTransform: 'none',
                      borderColor: accent,
                      color: selected ? '#fff' : accentDark,
                      bgcolor: selected ? accent : 'transparent',
                      '&:hover': {
                        bgcolor: selected ? accentDark : 'rgba(91,155,181,0.1)',
                        borderColor: accent,
                      },
                    }}
                  >
                    {formatTimeLabel(slot.startTime, timezone)}
                  </Button>
                );
              })}
            </Box>
          )}

          <Box sx={{ mt: 3, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <Button
              variant="contained"
              disabled={!selectedSlot || booking || slotsLoading}
              onClick={handleBook}
              sx={{
                textTransform: 'none',
                bgcolor: accent,
                '&:hover': { bgcolor: accentDark },
                minWidth: 160,
              }}
            >
              {booking ? 'Booking…' : 'Confirm appointment'}
            </Button>
            <Button
              variant="text"
              disabled={slotsLoading}
              onClick={loadAvailability}
              sx={{ textTransform: 'none', color: accentDark }}
            >
              Refresh times
            </Button>
            {selectedSlot && (
              <Typography variant="body2" color="text.secondary">
                Selected:{' '}
                {formatDayLabel(new Date(selectedSlot.startTime))}{' '}
                {formatTimeLabel(selectedSlot.startTime, timezone)}
              </Typography>
            )}
          </Box>
        </Paper>
      </Container>
    </>
  );
}
