'use client';

import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import DoctorCalendarForm from './DoctorCalendarForm';

/**
 * Admin/Doctor dialog to configure a doctor's Calendly calendar.
 */
export default function DoctorCalendarDialog({ open, user, onClose, onSaved }) {
  const userId = user?.user_id;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Doctor calendar</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: 1 }}>
          {user?.name || user?.email} — patients booking this doctor use these Calendly settings.
          Blank fields fall back to System Settings → Calendar.
        </Typography>
        {open && userId ? (
          <DoctorCalendarForm
            userId={userId}
            defaultDisplayName={user?.name || ''}
            onSaved={onSaved}
          />
        ) : (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <CircularProgress />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ textTransform: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
