'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Header from '../../components/Header';
import { useBasicAccess } from '../../hooks/useAccessControl';
import { useRequireFeature } from '../../hooks/useFeatureFlags';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { CloudUpload, Science, OpenInNew, DeleteOutline } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function formatBytes(n) {
  if (!n && n !== 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-US', {
      timeZone: 'America/Jamaica',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export default function LabResultsPage() {
  useBasicAccess();
  useRequireFeature('labResults');
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [storage, setStorage] = useState(null);
  const [files, setFiles] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lab-results');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setStorage(data.storage || null);
      setFiles(data.files || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const uploadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/lab-results', {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setFeedback({ type: 'success', message: `"${file.name}" uploaded successfully.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onPick = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  const removeFromList = async (id) => {
    if (!window.confirm('Remove this upload from your list? The clinic copy is kept.')) {
      return;
    }
    try {
      const res = await fetch(`/api/lab-results/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove');
      await load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
          <Science sx={{ color: accent }} />
          <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
            Lab Results
          </Typography>
        </Stack>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Upload lab result documents for your care team. Files are stored securely in the
          clinic&apos;s configured folder, in a directory just for you.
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
        ) : !storage?.enabled ? (
          <Paper
            elevation={0}
            sx={{ p: 4, border: '1px solid rgba(91, 155, 181, 0.25)', textAlign: 'center' }}
          >
            <Typography color="text.secondary">
              Lab result uploads are not available yet. Please check back after your clinic
              finishes configuring storage.
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={3}>
            <Paper
              elevation={0}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              sx={{
                p: 4,
                border: dragOver
                  ? `2px dashed ${accent}`
                  : '1px solid rgba(91, 155, 181, 0.25)',
                bgcolor: dragOver ? 'rgba(91, 155, 181, 0.06)' : 'transparent',
                textAlign: 'center',
              }}
            >
              <CloudUpload sx={{ fontSize: 48, color: accent, mb: 1 }} />
              <Typography variant="h6" sx={{ mb: 1 }}>
                Upload a lab result
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Accepted: {(storage.allowedLabels || []).join(', ') || '—'}
                {' · '}
                Max {storage.maxSizeMb} MB
              </Typography>
              <input
                ref={inputRef}
                type="file"
                hidden
                accept={storage.accept || undefined}
                onChange={onPick}
              />
              <Button
                variant="contained"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                sx={{
                  textTransform: 'none',
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {uploading ? 'Uploading…' : 'Choose file'}
              </Button>
              {uploading && <LinearProgress sx={{ mt: 2 }} />}
            </Paper>

            <Box>
              <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                Your uploads
              </Typography>
              {files.length === 0 ? (
                <Typography color="text.secondary">No lab results uploaded yet.</Typography>
              ) : (
                <Paper
                  elevation={0}
                  sx={{ border: '1px solid rgba(91, 155, 181, 0.2)' }}
                >
                  <List disablePadding>
                    {files.map((f, idx) => (
                      <ListItem
                        key={f.id}
                        divider={idx < files.length - 1}
                        secondaryAction={
                          <Stack direction="row" spacing={0.5}>
                            {f.webUrl && (
                              <Button
                                size="small"
                                href={f.webUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                startIcon={<OpenInNew />}
                                sx={{ textTransform: 'none' }}
                              >
                                Open
                              </Button>
                            )}
                            <Button
                              size="small"
                              color="inherit"
                              startIcon={<DeleteOutline />}
                              onClick={() => removeFromList(f.id)}
                              sx={{ textTransform: 'none' }}
                            >
                              Remove
                            </Button>
                          </Stack>
                        }
                      >
                        <ListItemText
                          primary={f.originalName || f.fileName}
                          secondary={`${formatBytes(f.size)} · ${formatDate(f.createdAt)}`}
                          sx={{ pr: 12 }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              )}
            </Box>
          </Stack>
        )}
      </Container>
    </>
  );
}
