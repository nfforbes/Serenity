'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Paper,
} from '@mui/material';
import SignaturePad from './SignaturePad';

/**
 * Shared structure for admin-authored consent forms:
 * title, body text, patient name/DOB/date, signature, save/complete.
 */
export default function GenericConsentForm({
  title,
  bodyText,
  initialData = {},
  onSave,
  saving = false,
  readOnly = false,
}) {
  const locked = readOnly || Boolean(initialData.complete);
  const [patientName, setPatientName] = useState(initialData.patientName || '');
  const [patientDOB, setPatientDOB] = useState(initialData.patientDOB || '');
  const [consentDate, setConsentDate] = useState(
    initialData.consentDate || new Date().toISOString().slice(0, 10)
  );
  const [signature, setSignature] = useState(initialData.signature || null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setPatientName(initialData.patientName || '');
    setPatientDOB(initialData.patientDOB || '');
    setConsentDate(initialData.consentDate || new Date().toISOString().slice(0, 10));
    setSignature(initialData.signature || null);
  }, [initialData.templateId, initialData.patientName, initialData.patientDOB, initialData.consentDate, initialData.signature]);

  const handleSave = async (complete) => {
    setError('');
    setSuccess('');
    if (!patientName.trim()) {
      setError('Patient name is required');
      return;
    }
    if (!patientDOB) {
      setError('Date of birth is required');
      return;
    }
    if (!consentDate) {
      setError('Consent date is required');
      return;
    }
    if (complete && !signature) {
      setError('Signature is required to complete this form');
      return;
    }
    try {
      await onSave({
        patientName: patientName.trim(),
        patientDOB,
        consentDate,
        signature,
        complete,
      });
      setSuccess(complete ? 'Consent form completed' : 'Consent form saved');
    } catch (err) {
      setError(err.message || 'Failed to save');
    }
  };

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid rgba(91, 155, 181, 0.25)' }}>
      <Typography variant="h5" sx={{ color: '#3D7A94', fontWeight: 600, mb: 2 }}>
        {title}
      </Typography>

      <Typography
        variant="body1"
        sx={{
          whiteSpace: 'pre-wrap',
          color: '#2C3E50',
          lineHeight: 1.7,
          mb: 3,
        }}
      >
        {bodyText}
      </Typography>

      <Stack spacing={2} sx={{ maxWidth: 520, mb: 3 }}>
        <TextField
          label="Patient full name"
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          disabled={locked || saving}
          fullWidth
          required
        />
        <TextField
          label="Date of birth"
          type="date"
          value={patientDOB}
          onChange={(e) => setPatientDOB(e.target.value)}
          disabled={locked || saving}
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="Consent date"
          type="date"
          value={consentDate}
          onChange={(e) => setConsentDate(e.target.value)}
          disabled={locked || saving}
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
        />
      </Stack>

      <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
        Signature
      </Typography>
      {locked && signature ? (
        <Box
          component="img"
          src={signature}
          alt="Signature"
          sx={{ maxWidth: '100%', border: '1px solid #C5D9E3', borderRadius: 1, bgcolor: '#fff' }}
        />
      ) : (
        <SignaturePad value={signature} onChange={setSignature} disabled={locked || saving} />
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mt: 2 }}>
          {success}
        </Alert>
      )}

      {!locked && (
        <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            onClick={() => handleSave(false)}
            disabled={saving}
            sx={{ textTransform: 'none', borderColor: '#5B9BB5', color: '#3D7A94' }}
          >
            {saving ? <CircularProgress size={20} /> : 'Save draft'}
          </Button>
          <Button
            variant="contained"
            onClick={() => handleSave(true)}
            disabled={saving}
            sx={{
              textTransform: 'none',
              backgroundColor: '#5B9BB5',
              '&:hover': { backgroundColor: '#3D7A94' },
            }}
          >
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Complete & lock'}
          </Button>
        </Box>
      )}

      {locked && (
        <Alert severity="info" sx={{ mt: 2 }}>
          This consent form has been completed and is locked.
        </Alert>
      )}
    </Paper>
  );
}
