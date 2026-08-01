'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Stack,
  Alert,
  CircularProgress,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  IconButton,
} from '@mui/material';
import { Add, Edit, Delete, Refresh } from '@mui/icons-material';

const emptyForm = {
  name: '',
  description: '',
  bodyText: '',
  requiredForAll: false,
  active: true,
};

export default function AdminConsentTemplates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingSystem, setEditingSystem] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/consent-templates');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load templates');
      setTemplates(data.templates || []);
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
    setEditingId(null);
    setEditingSystem(false);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (template) => {
    setEditingId(template.id);
    setEditingSystem(Boolean(template.isSystem));
    setForm({
      name: template.name,
      description: template.description || '',
      bodyText: template.bodyText,
      requiredForAll: Boolean(template.requiredForAll),
      active: template.active !== false,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const url = editingId
        ? `/api/admin/consent-templates/${editingId}`
        : '/api/admin/consent-templates';
      const method = editingId ? 'PATCH' : 'POST';
      const payload = editingSystem
        ? {
            name: form.name,
            description: form.description,
            bodyText: form.bodyText,
            active: form.active,
          }
        : form;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setDialogOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this consent template? Existing signatures are kept.')) return;
    try {
      const res = await fetch(`/api/admin/consent-templates/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const systemTemplates = templates.filter((t) => t.isSystem);
  const customTemplates = templates.filter((t) => !t.isSystem);

  const renderTemplateCard = (t, index) => (
    <Paper
      key={t.id}
      elevation={0}
      sx={{
        p: 2.5,
        border: '1px solid rgba(91, 155, 181, 0.25)',
        backgroundColor: index % 2 === 0 ? '#ffffff' : '#EBF4F8',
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
            {t.name}
          </Typography>
          {t.description ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {t.description}
            </Typography>
          ) : null}
          <Box sx={{ display: 'flex', gap: 1, mt: 1, mb: 1, flexWrap: 'wrap' }}>
            {t.isSystem && (
              <Chip
                size="small"
                label="Built-in form"
                sx={{ backgroundColor: 'rgba(91, 155, 181, 0.2)', color: '#3D7A94' }}
              />
            )}
            <Chip
              size="small"
              label={t.active ? 'Active' : 'Inactive'}
              color={t.active ? 'success' : 'default'}
            />
            {!t.isSystem && (
              <Chip
                size="small"
                label={t.requiredForAll ? 'Required for all' : 'Assign per user'}
                sx={{ backgroundColor: 'rgba(91, 155, 181, 0.15)', color: '#3D7A94' }}
              />
            )}
          </Box>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              whiteSpace: 'pre-wrap',
              maxHeight: 80,
              overflow: 'hidden',
            }}
          >
            {t.bodyText}
          </Typography>
        </Box>
        <Box>
          <IconButton onClick={() => openEdit(t)} aria-label="Edit">
            <Edit />
          </IconButton>
          {!t.isSystem && (
            <IconButton onClick={() => handleDelete(t.id)} aria-label="Delete" color="error">
              <Delete />
            </IconButton>
          )}
        </Box>
      </Box>
    </Paper>
  );

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ color: '#3D7A94', fontWeight: 600 }}>
            Consent Templates
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Edit built-in patient forms, or create custom forms to assign.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<Refresh />} onClick={load} sx={{ textTransform: 'none' }}>
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={openCreate}
            sx={{
              textTransform: 'none',
              backgroundColor: '#5B9BB5',
              '&:hover': { backgroundColor: '#3D7A94' },
            }}
          >
            New template
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Stack spacing={4}>
          <Box>
            <Typography variant="h6" sx={{ color: '#3D7A94', mb: 1.5, fontWeight: 600 }}>
              Existing forms
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              These are the standard consent forms patients already sign. Edit the title or body
              text as needed.
            </Typography>
            <Stack spacing={2}>{systemTemplates.map((t, i) => renderTemplateCard(t, i))}</Stack>
          </Box>

          <Box>
            <Typography variant="h6" sx={{ color: '#3D7A94', mb: 1.5, fontWeight: 600 }}>
              Custom templates
            </Typography>
            {customTemplates.length === 0 ? (
              <Alert severity="info">
                No custom templates yet. Create one to assign per patient or require for all.
              </Alert>
            ) : (
              <Stack spacing={2}>
                {customTemplates.map((t, i) => renderTemplateCard(t, i))}
              </Stack>
            )}
          </Box>
        </Stack>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingId
            ? editingSystem
              ? 'Edit existing form'
              : 'Edit template'
            : 'New consent template'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Form name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label="Short description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              fullWidth
              helperText={
                editingSystem
                  ? 'Shown under the form title for patients.'
                  : 'Optional label for admins and patients.'
              }
            />
            <TextField
              label="Body text"
              value={form.bodyText}
              onChange={(e) => setForm((f) => ({ ...f, bodyText: e.target.value }))}
              fullWidth
              required
              multiline
              minRows={10}
              helperText="Patients will see this text above the signature fields."
            />
            {!editingSystem && (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form.requiredForAll}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, requiredForAll: e.target.checked }))
                    }
                  />
                }
                label="Required for all patients"
              />
            )}
            {editingId && (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form.active}
                    onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  />
                }
                label="Active"
              />
            )}
            {editingSystem && (
              <Alert severity="info">
                Signature fields and special questions for this form stay the same; only the
                displayed name and body text are editable here.
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || !form.name.trim() || !form.bodyText.trim()}
            sx={{
              textTransform: 'none',
              backgroundColor: '#5B9BB5',
              '&:hover': { backgroundColor: '#3D7A94' },
            }}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
