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
  FormGroup,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
  Paper,
  Checkbox,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

export default function FileStorageSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [availability, setAvailability] = useState({
    sharepoint: false,
    googleDrive: false,
    googleDriveScope: false,
    needsGoogleReconnect: false,
  });

  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState('sharepoint');
  const [folderPath, setFolderPath] = useState('Lab Results');
  const [googleFolderName, setGoogleFolderName] = useState('Lab Results');
  const [googleFolderId, setGoogleFolderId] = useState('');
  const [acceptImages, setAcceptImages] = useState(true);
  const [acceptVideos, setAcceptVideos] = useState(false);
  const [acceptText, setAcceptText] = useState(true);
  const [acceptPdfs, setAcceptPdfs] = useState(true);
  const [maxSizeMb, setMaxSizeMb] = useState(10);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/lab-results-storage');
      const c = data.config || {};
      setEnabled(Boolean(c.enabled));
      setProvider(c.provider || 'sharepoint');
      setFolderPath(c.folderPath || 'Lab Results');
      setGoogleFolderName(c.googleFolderName || 'Lab Results');
      setGoogleFolderId(c.googleFolderId || '');
      setAcceptImages(c.acceptImages !== false);
      setAcceptVideos(c.acceptVideos === true);
      setAcceptText(c.acceptText !== false);
      setAcceptPdfs(c.acceptPdfs !== false);
      setMaxSizeMb(c.maxSizeMb || 10);
      setAvailability(data.availability || {});
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load file storage settings',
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
      const { data } = await axios.put('/api/admin/settings/lab-results-storage', {
        enabled,
        provider,
        folderPath,
        googleFolderName,
        googleFolderId,
        acceptImages,
        acceptVideos,
        acceptText,
        acceptPdfs,
        maxSizeMb: Number(maxSizeMb),
      });
      if (data.config?.googleFolderId) {
        setGoogleFolderId(data.config.googleFolderId);
      }
      setFeedback({ type: 'success', message: 'File storage settings saved.' });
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
          File Storage
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Configure where patient lab results are stored (SharePoint or Google Drive),
          which file types are accepted, and maximum upload size. Each patient gets a
          subfolder under the directory you choose.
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

        {!availability.sharepoint && !availability.googleDrive && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            Neither SharePoint nor Google Drive is ready. Configure Microsoft app
            credentials + <code>MS365_SHAREPOINT_SITE_ID</code> for SharePoint, or
            connect Google under{' '}
            <Link href="/admin/settings/email">Email settings</Link> for Drive.
          </Alert>
        )}

        {(availability.needsGoogleReconnect ||
          (provider === 'google_drive' && availability.googleDrive)) && (
          <Alert severity="info" sx={{ mb: 3 }}>
            Google Drive needs the Drive permission. After saving Client ID/Secret,{' '}
            <Button
              href="/api/admin/google/auth"
              size="small"
              sx={{ textTransform: 'none' }}
            >
              Reconnect Google
            </Button>{' '}
            to grant Gmail + Drive access.
          </Alert>
        )}

        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Stack spacing={2.5}>
            <FormControlLabel
              control={
                <Switch
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  color="primary"
                />
              }
              label="Enable patient lab result uploads"
            />

            <FormControl fullWidth>
              <InputLabel id="storage-provider-label">Storage provider</InputLabel>
              <Select
                labelId="storage-provider-label"
                label="Storage provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              >
                <MenuItem value="sharepoint" disabled={!availability.sharepoint}>
                  SharePoint
                  {!availability.sharepoint ? ' (not configured)' : ''}
                </MenuItem>
                <MenuItem value="google_drive" disabled={!availability.googleDrive}>
                  Google Drive
                  {!availability.googleDrive ? ' (not connected)' : ''}
                </MenuItem>
              </Select>
            </FormControl>

            {provider === 'sharepoint' ? (
              <TextField
                label="SharePoint folder path"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                fullWidth
                helperText='Path under the site drive root, e.g. "Lab Results" or "Clinical/Lab Results". Created if missing.'
              />
            ) : (
              <>
                <TextField
                  label="Google Drive folder name"
                  value={googleFolderName}
                  onChange={(e) => setGoogleFolderName(e.target.value)}
                  fullWidth
                  helperText="Created under My Drive if it does not exist."
                />
                <TextField
                  label="Google Drive folder ID (optional)"
                  value={googleFolderId}
                  onChange={(e) => setGoogleFolderId(e.target.value)}
                  fullWidth
                  helperText="Filled automatically on save. Paste an existing folder ID to use that folder."
                />
              </>
            )}

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Accepted file types
              </Typography>
              <FormGroup row>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={acceptImages}
                      onChange={(e) => setAcceptImages(e.target.checked)}
                    />
                  }
                  label="Images"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={acceptVideos}
                      onChange={(e) => setAcceptVideos(e.target.checked)}
                    />
                  }
                  label="Videos"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={acceptText}
                      onChange={(e) => setAcceptText(e.target.checked)}
                    />
                  }
                  label="Text"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={acceptPdfs}
                      onChange={(e) => setAcceptPdfs(e.target.checked)}
                    />
                  }
                  label="PDFs"
                />
              </FormGroup>
            </Box>

            <TextField
              label="Max file size (MB)"
              type="number"
              value={maxSizeMb}
              onChange={(e) => setMaxSizeMb(e.target.value)}
              inputProps={{ min: 1, max: 100, step: 1 }}
              fullWidth
              helperText="Maximum 100 MB per file."
            />

            <Box>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving}
                sx={{
                  textTransform: 'none',
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {saving ? <CircularProgress size={18} /> : 'Save file storage settings'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </>
  );
}
