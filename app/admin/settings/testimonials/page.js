'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAdminAccess } from '../../../../hooks/useAccessControl';
import Header from '../../../../components/Header';
import { invalidateTestimonialsPublicCache } from '../../../../hooks/useTestimonialsPublic';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  IconButton,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Add, ArrowBack, Delete, FormatQuote } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function newId(prefix = 't') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const emptyItem = () => ({
  id: newId('t'),
  quote: '',
  author: '',
  active: true,
});

export default function TestimonialsSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [displayCount, setDisplayCount] = useState(3);
  const [selectionMode, setSelectionMode] = useState('random');
  const [featuredIds, setFeaturedIds] = useState([]);
  const [items, setItems] = useState([]);

  const activeItems = useMemo(() => items.filter((i) => i.active), [items]);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/testimonials');
      const c = data.content || {};
      setEnabled(Boolean(c.enabled));
      setDisplayCount(c.displayCount || 3);
      setSelectionMode(c.selectionMode || 'random');
      setFeaturedIds(Array.isArray(c.featuredIds) ? c.featuredIds : []);
      setItems(Array.isArray(c.items) ? c.items : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load testimonials',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateItem = (index, patch) => {
    setItems((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const toggleFeatured = (id) => {
    setFeaturedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    );
  };

  const moveFeatured = (id, direction) => {
    setFeaturedIds((ids) => {
      const idx = ids.indexOf(id);
      if (idx < 0) return ids;
      const next = [...ids];
      const swap = idx + direction;
      if (swap < 0 || swap >= next.length) return ids;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const cleaned = items
        .map((item) => ({
          ...item,
          quote: String(item.quote || '').trim(),
          author: String(item.author || '').trim(),
        }))
        .filter((item) => item.quote);

      if (enabled && !cleaned.some((i) => i.active)) {
        setFeedback({
          type: 'error',
          message: 'Enable at least one active testimonial, or turn the page off.',
        });
        setSaving(false);
        return;
      }

      const { data } = await axios.put('/api/admin/settings/testimonials', {
        enabled,
        displayCount: Number(displayCount) || 3,
        selectionMode,
        featuredIds,
        items: cleaned,
      });
      const c = data.content || {};
      setEnabled(Boolean(c.enabled));
      setDisplayCount(c.displayCount || 3);
      setSelectionMode(c.selectionMode || 'random');
      setFeaturedIds(Array.isArray(c.featuredIds) ? c.featuredIds : []);
      setItems(Array.isArray(c.items) ? c.items : []);
      invalidateTestimonialsPublicCache();
      setFeedback({ type: 'success', message: 'Testimonials saved.' });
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
          Back to settings
        </Button>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <FormatQuote sx={{ color: accent }} />
          <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
            Testimonials
          </Typography>
        </Box>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Manage patient quotes, show or hide the public Testimonials page, and choose how many
          appear (random, specific, or a mix).
        </Typography>

        {feedback && (
          <Alert severity={feedback.type} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        )}

        <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}>
          <FormControlLabel
            control={
              <Switch
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                color="primary"
              />
            }
            label={
              enabled
                ? 'Testimonials page is ON (shown in menu when quotes exist)'
                : 'Testimonials page is OFF (hidden from menu)'
            }
          />

          <Stack spacing={2} sx={{ mt: 2 }}>
            <TextField
              label="How many to show on the public page"
              type="number"
              size="small"
              value={displayCount}
              onChange={(e) => setDisplayCount(e.target.value)}
              inputProps={{ min: 1, max: 50 }}
              helperText={`Up to ${activeItems.length || 0} active quote(s) available.`}
              sx={{ maxWidth: 280 }}
            />

            <FormControl>
              <FormLabel sx={{ color: accentDark, mb: 1 }}>Selection mode</FormLabel>
              <RadioGroup
                value={selectionMode}
                onChange={(e) => setSelectionMode(e.target.value)}
              >
                <FormControlLabel
                  value="random"
                  control={<Radio />}
                  label="Random — pick at random from active quotes"
                />
                <FormControlLabel
                  value="specific"
                  control={<Radio />}
                  label="Specific — only the featured quotes (in order below)"
                />
                <FormControlLabel
                  value="combined"
                  control={<Radio />}
                  label="Combined — featured first, then fill remaining slots at random"
                />
              </RadioGroup>
              <FormHelperText>
                For Specific / Combined, mark quotes as Featured in the list below. Drag order with
                Move up / Move down.
              </FormHelperText>
            </FormControl>
          </Stack>
        </Paper>

        {(selectionMode === 'specific' || selectionMode === 'combined') &&
        featuredIds.length > 0 ? (
          <Paper
            elevation={0}
            sx={{ p: 2, mb: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark, mb: 1 }}>
              Featured order
            </Typography>
            <Stack spacing={1}>
              {featuredIds.map((id, index) => {
                const item = items.find((i) => i.id === id);
                if (!item) return null;
                return (
                  <Box
                    key={id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      flexWrap: 'wrap',
                    }}
                  >
                    <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
                      {index + 1}. {item.quote.slice(0, 80)}
                      {item.quote.length > 80 ? '…' : ''}
                    </Typography>
                    <Button
                      size="small"
                      disabled={index === 0}
                      onClick={() => moveFeatured(id, -1)}
                      sx={{ textTransform: 'none' }}
                    >
                      Move up
                    </Button>
                    <Button
                      size="small"
                      disabled={index === featuredIds.length - 1}
                      onClick={() => moveFeatured(id, 1)}
                      sx={{ textTransform: 'none' }}
                    >
                      Move down
                    </Button>
                  </Box>
                );
              })}
            </Stack>
          </Paper>
        ) : null}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ color: accentDark }}>
            Quotes
          </Typography>
          <Button
            startIcon={<Add />}
            onClick={() => setItems((list) => [...list, emptyItem()])}
            sx={{ textTransform: 'none', color: accentDark }}
          >
            Add testimonial
          </Button>
        </Box>

        <Stack spacing={2} divider={<Divider flexItem />}>
          {items.map((item, index) => (
            <Paper
              key={item.id}
              elevation={0}
              sx={{ p: 2, border: '1px solid rgba(91, 155, 181, 0.2)' }}
            >
              <Stack spacing={1.5}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={item.active !== false}
                        onChange={(e) => updateItem(index, { active: e.target.checked })}
                        size="small"
                      />
                    }
                    label={item.active !== false ? 'Active' : 'Inactive'}
                  />
                  <IconButton
                    aria-label="Delete testimonial"
                    color="error"
                    onClick={() => {
                      setItems((list) => list.filter((_, i) => i !== index));
                      setFeaturedIds((ids) => ids.filter((id) => id !== item.id));
                    }}
                  >
                    <Delete />
                  </IconButton>
                </Box>
                <TextField
                  label="Quote"
                  value={item.quote}
                  onChange={(e) => updateItem(index, { quote: e.target.value })}
                  multiline
                  minRows={2}
                  fullWidth
                />
                <TextField
                  label="Author"
                  value={item.author}
                  onChange={(e) => updateItem(index, { author: e.target.value })}
                  placeholder="e.g. Shared with patient consent"
                  fullWidth
                  size="small"
                />
                {(selectionMode === 'specific' || selectionMode === 'combined') && (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={featuredIds.includes(item.id)}
                        onChange={() => toggleFeatured(item.id)}
                        disabled={item.active === false}
                      />
                    }
                    label="Featured (used for Specific / Combined selection)"
                  />
                )}
              </Stack>
            </Paper>
          ))}
        </Stack>

        {!items.length ? (
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            No testimonials yet. Add one to get started.
          </Typography>
        ) : null}

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            sx={{
              textTransform: 'none',
              backgroundColor: accent,
              '&:hover': { backgroundColor: accentDark },
            }}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Box>
      </Container>
    </>
  );
}
