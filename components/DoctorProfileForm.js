'use client';

import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Add, Delete, Link as LinkIcon } from '@mui/icons-material';
import {
  DOCTOR_MEDIA_KINDS,
  DOCTOR_PROFILE_SOCIAL_PLATFORMS,
} from '../lib/doctor-profile-constants';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

const emptyForm = {
  published: false,
  slug: '',
  displayName: '',
  title: '',
  headline: '',
  bio: '',
  credentials: [],
  specialtiesText: '',
  photoUrl: '',
  socialLinks: [],
  mediaLinks: [],
  gallery: [],
};

function toForm(profile) {
  if (!profile) return { ...emptyForm };
  return {
    published: profile.published === true,
    slug: profile.slug || '',
    displayName: profile.displayName || '',
    title: profile.title || '',
    headline: profile.headline || '',
    bio: profile.bio || '',
    credentials: Array.isArray(profile.credentials)
      ? profile.credentials.map((c) => ({
          label: c.label || '',
          detail: c.detail || '',
        }))
      : [],
    specialtiesText: Array.isArray(profile.specialties)
      ? profile.specialties.join(', ')
      : '',
    photoUrl: profile.photoUrl || '',
    socialLinks: Array.isArray(profile.socialLinks)
      ? profile.socialLinks.map((s) => ({
          platform: s.platform || 'other',
          url: s.url || '',
          label: s.label || '',
        }))
      : [],
    mediaLinks: Array.isArray(profile.mediaLinks)
      ? profile.mediaLinks.map((m) => ({
          title: m.title || '',
          url: m.url || '',
          kind: m.kind || 'other',
        }))
      : [],
    gallery: Array.isArray(profile.gallery)
      ? profile.gallery.map((g) => ({
          url: g.url || '',
          caption: g.caption || '',
        }))
      : [],
  };
}

function toPayload(form) {
  return {
    published: form.published,
    slug: form.slug,
    displayName: form.displayName,
    title: form.title,
    headline: form.headline,
    bio: form.bio,
    credentials: form.credentials,
    specialties: form.specialtiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    photoUrl: form.photoUrl,
    socialLinks: form.socialLinks,
    mediaLinks: form.mediaLinks,
    gallery: form.gallery,
  };
}

/**
 * Shared doctor public-profile editor (self-serve).
 */
export default function DoctorProfileForm({ apiBase = '/api/doctor/profile' }) {
  const [form, setForm] = useState(emptyForm);
  const [publicPath, setPublicPath] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(apiBase, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load profile');
        if (cancelled) return;
        setForm(toForm(data.profile));
        setPublicPath(data.profile?.publicPath || null);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(apiBase, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toPayload(form)),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setForm(toForm(data.profile));
      setPublicPath(data.profile?.publicPath || null);
      setSuccess('Profile saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (file, kind = 'photo') => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', kind);
      const res = await fetch('/api/doctor/profile/media', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm(toForm(data.profile));
      setPublicPath(data.profile?.publicPath || null);
      setSuccess(kind === 'gallery' ? 'Gallery image added.' : 'Photo updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <CircularProgress sx={{ color: accent }} />
      </Box>
    );
  }

  return (
    <Stack spacing={2.5}>
      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <FormControlLabel
        control={
          <Switch
            checked={form.published}
            onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
          />
        }
        label="Publish on About → Our Doctors"
      />

      {publicPath && form.published && (
        <Alert severity="info" icon={<LinkIcon />}>
          Public page:{' '}
          <Box
            component="a"
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: accentDark, fontWeight: 600 }}
          >
            {publicPath}
          </Box>
        </Alert>
      )}

      <TextField
        label="Display name"
        value={form.displayName}
        onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
        fullWidth
        required
      />
      <TextField
        label="URL slug"
        value={form.slug}
        onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
        fullWidth
        helperText="Used in /about/doctors/your-slug — leave blank to auto-generate from name when publishing"
        placeholder="dr-kadria-fairclough"
      />
      <TextField
        label="Title / credentials line"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        fullWidth
        placeholder="MD, Family Physician"
      />
      <TextField
        label="Headline"
        value={form.headline}
        onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
        fullWidth
        placeholder="Short tagline shown under your name"
      />
      <TextField
        label="Bio"
        value={form.bio}
        onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
        fullWidth
        multiline
        minRows={5}
      />
      <TextField
        label="Specialties"
        value={form.specialtiesText}
        onChange={(e) => setForm((f) => ({ ...f, specialtiesText: e.target.value }))}
        fullWidth
        helperText="Comma-separated, e.g. Weight management, Family medicine"
      />

      <Divider />
      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
        Profile photo
      </Typography>
      {form.photoUrl ? (
        <Box
          component="img"
          src={form.photoUrl}
          alt="Profile"
          sx={{
            width: 160,
            height: 160,
            objectFit: 'cover',
            borderRadius: 2,
            border: '1px solid rgba(91,155,181,0.3)',
          }}
        />
      ) : null}
      <Button
        variant="outlined"
        component="label"
        disabled={uploading}
        sx={{ textTransform: 'none', alignSelf: 'flex-start', color: accentDark }}
      >
        {uploading ? 'Uploading…' : 'Upload photo'}
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => uploadPhoto(e.target.files?.[0], 'photo')}
        />
      </Button>
      <TextField
        label="Photo URL"
        value={form.photoUrl}
        onChange={(e) => setForm((f) => ({ ...f, photoUrl: e.target.value }))}
        fullWidth
        helperText="Or paste an image URL"
      />

      <Divider />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
          Credentials
        </Typography>
        <Button
          startIcon={<Add />}
          onClick={() =>
            setForm((f) => ({
              ...f,
              credentials: [...f.credentials, { label: '', detail: '' }],
            }))
          }
          sx={{ textTransform: 'none' }}
        >
          Add
        </Button>
      </Box>
      {form.credentials.map((c, idx) => (
        <Stack key={`cred-${idx}`} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            label="Credential"
            value={c.label}
            onChange={(e) =>
              setForm((f) => {
                const credentials = [...f.credentials];
                credentials[idx] = { ...credentials[idx], label: e.target.value };
                return { ...f, credentials };
              })
            }
            fullWidth
          />
          <TextField
            label="Detail (school, year…)"
            value={c.detail}
            onChange={(e) =>
              setForm((f) => {
                const credentials = [...f.credentials];
                credentials[idx] = { ...credentials[idx], detail: e.target.value };
                return { ...f, credentials };
              })
            }
            fullWidth
          />
          <IconButton
            aria-label="Remove credential"
            onClick={() =>
              setForm((f) => ({
                ...f,
                credentials: f.credentials.filter((_, i) => i !== idx),
              }))
            }
          >
            <Delete />
          </IconButton>
        </Stack>
      ))}

      <Divider />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
          Social links
        </Typography>
        <Button
          startIcon={<Add />}
          onClick={() =>
            setForm((f) => ({
              ...f,
              socialLinks: [
                ...f.socialLinks,
                { platform: 'instagram', url: '', label: '' },
              ],
            }))
          }
          sx={{ textTransform: 'none' }}
        >
          Add
        </Button>
      </Box>
      {form.socialLinks.map((s, idx) => (
        <Stack key={`social-${idx}`} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <FormControl sx={{ minWidth: 160 }}>
            <InputLabel id={`social-platform-${idx}`}>Platform</InputLabel>
            <Select
              labelId={`social-platform-${idx}`}
              label="Platform"
              value={s.platform}
              onChange={(e) =>
                setForm((f) => {
                  const socialLinks = [...f.socialLinks];
                  socialLinks[idx] = { ...socialLinks[idx], platform: e.target.value };
                  return { ...f, socialLinks };
                })
              }
            >
              {DOCTOR_PROFILE_SOCIAL_PLATFORMS.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="URL"
            value={s.url}
            onChange={(e) =>
              setForm((f) => {
                const socialLinks = [...f.socialLinks];
                socialLinks[idx] = { ...socialLinks[idx], url: e.target.value };
                return { ...f, socialLinks };
              })
            }
            fullWidth
          />
          <IconButton
            aria-label="Remove social link"
            onClick={() =>
              setForm((f) => ({
                ...f,
                socialLinks: f.socialLinks.filter((_, i) => i !== idx),
              }))
            }
          >
            <Delete />
          </IconButton>
        </Stack>
      ))}

      <Divider />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
          Media links
        </Typography>
        <Button
          startIcon={<Add />}
          onClick={() =>
            setForm((f) => ({
              ...f,
              mediaLinks: [...f.mediaLinks, { title: '', url: '', kind: 'video' }],
            }))
          }
          sx={{ textTransform: 'none' }}
        >
          Add
        </Button>
      </Box>
      <Typography variant="body2" color="text.secondary">
        Interviews, podcasts, videos, or articles to feature on your public page.
      </Typography>
      {form.mediaLinks.map((m, idx) => (
        <Stack key={`media-${idx}`} spacing={1}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <FormControl sx={{ minWidth: 160 }}>
              <InputLabel id={`media-kind-${idx}`}>Type</InputLabel>
              <Select
                labelId={`media-kind-${idx}`}
                label="Type"
                value={m.kind}
                onChange={(e) =>
                  setForm((f) => {
                    const mediaLinks = [...f.mediaLinks];
                    mediaLinks[idx] = { ...mediaLinks[idx], kind: e.target.value };
                    return { ...f, mediaLinks };
                  })
                }
              >
                {DOCTOR_MEDIA_KINDS.map((k) => (
                  <MenuItem key={k.id} value={k.id}>
                    {k.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Title"
              value={m.title}
              onChange={(e) =>
                setForm((f) => {
                  const mediaLinks = [...f.mediaLinks];
                  mediaLinks[idx] = { ...mediaLinks[idx], title: e.target.value };
                  return { ...f, mediaLinks };
                })
              }
              fullWidth
            />
            <IconButton
              aria-label="Remove media link"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  mediaLinks: f.mediaLinks.filter((_, i) => i !== idx),
                }))
              }
            >
              <Delete />
            </IconButton>
          </Stack>
          <TextField
            label="URL"
            value={m.url}
            onChange={(e) =>
              setForm((f) => {
                const mediaLinks = [...f.mediaLinks];
                mediaLinks[idx] = { ...mediaLinks[idx], url: e.target.value };
                return { ...f, mediaLinks };
              })
            }
            fullWidth
          />
        </Stack>
      ))}

      <Divider />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
          Gallery
        </Typography>
        <Button
          component="label"
          startIcon={<Add />}
          disabled={uploading}
          sx={{ textTransform: 'none' }}
        >
          Add image
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => uploadPhoto(e.target.files?.[0], 'gallery')}
          />
        </Button>
      </Box>
      <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1.5}>
        {form.gallery.map((g, idx) => (
          <Box key={`gal-${idx}`} sx={{ position: 'relative' }}>
            <Box
              component="img"
              src={g.url}
              alt={g.caption || 'Gallery'}
              sx={{
                width: 100,
                height: 100,
                objectFit: 'cover',
                borderRadius: 1,
                border: '1px solid rgba(91,155,181,0.3)',
              }}
            />
            <IconButton
              size="small"
              sx={{ position: 'absolute', top: 0, right: 0, bgcolor: 'rgba(255,255,255,0.85)' }}
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  gallery: f.gallery.filter((_, i) => i !== idx),
                }))
              }
            >
              <Delete fontSize="small" />
            </IconButton>
          </Box>
        ))}
      </Stack>

      <Box>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
        >
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
      </Box>
    </Stack>
  );
}
