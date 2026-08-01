'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import MembershipAreaContentEditor from '../../../../components/MembershipAreaContentEditor';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Add, ArrowBack, Delete, Edit } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

const emptyOffering = {
  id: '',
  name: '',
  commitment: '',
  description: '',
  includesText: '',
  bestFor: '',
  priceDisplay: '',
  priceAmount: '',
  highlighted: false,
  active: true,
};

function OfferingsEditor() {
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [form, setForm] = useState(emptyOffering);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/settings/membership');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setOfferings(data.offerings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingIndex(-1);
    setForm({
      ...emptyOffering,
      id: `offering-${Date.now()}`,
    });
    setDialogOpen(true);
  };

  const openEdit = (offering, index) => {
    setEditingIndex(index);
    setForm({
      id: offering.id,
      name: offering.name,
      commitment: offering.commitment || '',
      description: offering.description || '',
      includesText: (offering.includes || []).join('\n'),
      bestFor: offering.bestFor || '',
      priceDisplay: offering.priceDisplay || '',
      priceAmount:
        offering.priceAmount != null && offering.priceAmount !== ''
          ? String(offering.priceAmount)
          : '',
      highlighted: Boolean(offering.highlighted),
      active: offering.active !== false,
    });
    setDialogOpen(true);
  };

  const persist = async (nextList) => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/settings/membership', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerings: nextList.map((o, i) => ({
            ...o,
            sortOrder: i,
            includes: Array.isArray(o.includes)
              ? o.includes
              : String(o.includesText || '')
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setOfferings(data.offerings || []);
      setDialogOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveForm = async () => {
    const offering = {
      id: form.id || `offering-${Date.now()}`,
      name: form.name.trim(),
      commitment: form.commitment.trim(),
      description: form.description.trim(),
      includes: form.includesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      bestFor: form.bestFor.trim(),
      priceDisplay: form.priceDisplay.trim(),
      priceAmount:
        form.priceAmount !== '' && form.priceAmount != null
          ? Number(form.priceAmount)
          : null,
      highlighted: form.highlighted,
      active: form.active,
    };
    if (!offering.name) {
      setError('Name is required');
      return;
    }
    const next =
      editingIndex >= 0
        ? offerings.map((o, i) => (i === editingIndex ? offering : o))
        : [...offerings, offering];
    await persist(next);
  };

  const handleDelete = async (index) => {
    if (!window.confirm('Delete this membership offering?')) return;
    const next = offerings.filter((_, i) => i !== index);
    await persist(next);
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          flexWrap: 'wrap',
          mb: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 640 }}>
          Configure membership offerings shown on the Serenity Sustain page and checkout.
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openCreate}
          sx={{
            textTransform: 'none',
            bgcolor: accent,
            '&:hover': { bgcolor: accentDark },
          }}
        >
          New offering
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress sx={{ color: accent }} />
        </Box>
      ) : offerings.length === 0 ? (
        <Alert severity="info">No offerings yet. Create one to get started.</Alert>
      ) : (
        <Stack spacing={2}>
          {offerings.map((o, index) => (
            <Paper
              key={o.id}
              elevation={0}
              sx={{
                p: 2.5,
                border: '1px solid rgba(91, 155, 181, 0.25)',
                backgroundColor: index % 2 === 0 ? '#fff' : '#EBF4F8',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 2,
                  flexWrap: 'wrap',
                }}
              >
                <Box sx={{ flex: 1, minWidth: 200 }}>
                  <Typography variant="h6" sx={{ color: '#2C3E50' }}>
                    {o.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {o.commitment}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={o.active ? 'Active' : 'Inactive'}
                      color={o.active ? 'success' : 'default'}
                    />
                    {o.highlighted && (
                      <Chip
                        size="small"
                        label="Highlighted"
                        sx={{ backgroundColor: 'rgba(91, 155, 181, 0.2)', color: accentDark }}
                      />
                    )}
                    {o.priceDisplay ? (
                      <Chip size="small" label={o.priceDisplay} variant="outlined" />
                    ) : null}
                  </Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1, whiteSpace: 'pre-wrap' }}
                  >
                    {o.description}
                  </Typography>
                </Box>
                <Box>
                  <IconButton onClick={() => openEdit(o, index)} aria-label="Edit">
                    <Edit />
                  </IconButton>
                  <IconButton
                    onClick={() => handleDelete(index)}
                    aria-label="Delete"
                    color="error"
                  >
                    <Delete />
                  </IconButton>
                </Box>
              </Box>
            </Paper>
          ))}
        </Stack>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingIndex >= 0 ? 'Edit offering' : 'New membership offering'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label="Commitment"
              value={form.commitment}
              onChange={(e) => setForm((f) => ({ ...f, commitment: e.target.value }))}
              fullWidth
              helperText="e.g. Month-to-Month Membership"
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              fullWidth
              multiline
              minRows={3}
            />
            <TextField
              label="Includes (one per line)"
              value={form.includesText}
              onChange={(e) => setForm((f) => ({ ...f, includesText: e.target.value }))}
              fullWidth
              multiline
              minRows={5}
            />
            <TextField
              label="Best for"
              value={form.bestFor}
              onChange={(e) => setForm((f) => ({ ...f, bestFor: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Price display"
              value={form.priceDisplay}
              onChange={(e) => setForm((f) => ({ ...f, priceDisplay: e.target.value }))}
              fullWidth
              helperText="Optional text shown on the card (e.g. Contact for price)"
            />
            <TextField
              label="Checkout amount (number)"
              type="number"
              value={form.priceAmount}
              onChange={(e) => setForm((f) => ({ ...f, priceAmount: e.target.value }))}
              fullWidth
              inputProps={{ min: 0, step: '0.01' }}
              helperText="Used for online card checkout (e.g. 199.00). Leave blank to hide from Pay page."
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.highlighted}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, highlighted: e.target.checked }))
                  }
                />
              }
              label="Highlighted card"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                />
              }
              label="Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveForm}
            disabled={saving || !form.name.trim()}
            sx={{
              textTransform: 'none',
              bgcolor: accent,
              '&:hover': { bgcolor: accentDark },
            }}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function MembershipSettingsPage() {
  useAdminAccess();
  const [configTab, setConfigTab] = useState(0);

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Button
          component={Link}
          href="/admin/settings"
          startIcon={<ArrowBack />}
          sx={{ mb: 2, textTransform: 'none', color: accentDark }}
        >
          System Settings
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark, mb: 0.5 }}>
          Membership
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Configure Sustain plan offerings and the Membership Area tabs patients see in the
          portal.
        </Typography>

        <Tabs
          value={configTab}
          onChange={(_, v) => setConfigTab(v)}
          sx={{
            mb: 3,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTabs-indicator': { backgroundColor: accent },
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              color: accent,
              '&.Mui-selected': { color: accentDark },
            },
          }}
        >
          <Tab label="Membership Area content" />
          <Tab label="Sustain offerings" />
        </Tabs>

        {configTab === 0 ? <MembershipAreaContentEditor /> : <OfferingsEditor />}
      </Container>
    </>
  );
}
