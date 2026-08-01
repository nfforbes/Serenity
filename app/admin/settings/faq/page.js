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
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Add, ArrowBack, Delete } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function FaqSettingsPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [pageTitle, setPageTitle] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [introText, setIntroText] = useState('');
  const [note, setNote] = useState('');
  const [tabs, setTabs] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/settings/faq');
      const c = data.content || {};
      setPageTitle(c.pageTitle || '');
      setSeoTitle(c.seoTitle || '');
      setSeoDescription(c.seoDescription || '');
      setIntroText((c.introParagraphs || []).join('\n\n'));
      setNote(c.note || '');
      setTabs(
        Array.isArray(c.tabs)
          ? c.tabs.map((t) => {
              const aliases = t.topicAliases || t.glpAliases || [];
              return {
                ...t,
                topicAliasesText: Array.isArray(aliases) ? aliases.join(', ') : '',
                items: Array.isArray(t.items) ? t.items : [],
              };
            })
          : []
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load FAQ settings',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateTab = (tabIndex, patch) => {
    setTabs((list) =>
      list.map((t, i) => (i === tabIndex ? { ...t, ...patch } : t))
    );
  };

  const updateItem = (tabIndex, itemIndex, patch) => {
    setTabs((list) =>
      list.map((t, i) => {
        if (i !== tabIndex) return t;
        const items = t.items.map((item, j) =>
          j === itemIndex ? { ...item, ...patch } : item
        );
        return { ...t, items };
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        pageTitle,
        seoTitle,
        seoDescription,
        introParagraphs: introText
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
        note,
        tabs: tabs.map((t) => {
          const aliases = String(t.topicAliasesText || '')
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean);
          return {
            id: t.id,
            label: t.label,
            footerNote: t.footerNote || '',
            topicAliases: aliases,
            glpAliases: aliases,
            items: t.items,
          };
        }),
      };
      await axios.put('/api/admin/settings/faq', payload);
      setFeedback({ type: 'success', message: 'FAQ saved.' });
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
          FAQ
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Content for the public FAQ page (/faq). Tabs group questions (e.g. Depression,
          Anxiety). Separate intro paragraphs with a blank line.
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

        <Paper
          elevation={0}
          sx={{ p: 3, mb: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
        >
          <Stack spacing={2.5}>
            <TextField
              label="Page heading"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              fullWidth
              helperText="H1 shown on /faq"
            />
            <TextField
              label="SEO title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              fullWidth
            />
            <TextField
              label="SEO description"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              fullWidth
              multiline
              minRows={2}
            />
            <TextField
              label="Intro text"
              value={introText}
              onChange={(e) => setIntroText(e.target.value)}
              fullWidth
              multiline
              minRows={5}
              helperText="Separate paragraphs with a blank line"
            />
            <TextField
              label="Note under intro"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              fullWidth
              multiline
              minRows={2}
            />
          </Stack>
        </Paper>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: accentDark }}>
            Tabs
          </Typography>
          <Button
            startIcon={<Add />}
            onClick={() =>
              setTabs((list) => [
                ...list,
                {
                  id: newId('tab'),
                  label: 'New tab',
                  topicAliasesText: '',
                  footerNote: '',
                  items: [{ id: newId('q'), question: '', answer: '' }],
                },
              ])
            }
            sx={{ textTransform: 'none', color: accentDark }}
          >
            Add tab
          </Button>
        </Box>

        <Stack spacing={3}>
          {tabs.map((tab, tabIndex) => (
            <Paper
              key={tab.id}
              elevation={0}
              sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
            >
              <Stack spacing={2}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: accentDark }}>
                    Tab {tabIndex + 1}
                  </Typography>
                  <IconButton
                    aria-label="Remove tab"
                    onClick={() => setTabs((list) => list.filter((_, i) => i !== tabIndex))}
                    disabled={tabs.length <= 1}
                  >
                    <Delete />
                  </IconButton>
                </Box>
                <TextField
                  label="Tab label"
                  value={tab.label}
                  onChange={(e) => updateTab(tabIndex, { label: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="URL aliases (?topic=…)"
                  value={tab.topicAliasesText || ''}
                  onChange={(e) => updateTab(tabIndex, { topicAliasesText: e.target.value })}
                  fullWidth
                  helperText="Comma-separated, e.g. depression, anxiety — opens this tab via /faq?topic=depression"
                />
                <TextField
                  label="Note under this tab"
                  value={tab.footerNote || ''}
                  onChange={(e) => updateTab(tabIndex, { footerNote: e.target.value })}
                  fullWidth
                  multiline
                  minRows={2}
                />

                <Divider />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: accentDark }}>
                    Questions
                  </Typography>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() =>
                      updateTab(tabIndex, {
                        items: [
                          ...tab.items,
                          { id: newId('q'), question: '', answer: '' },
                        ],
                      })
                    }
                    sx={{ textTransform: 'none' }}
                  >
                    Add question
                  </Button>
                </Box>

                {tab.items.map((item, itemIndex) => (
                  <Box
                    key={item.id}
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'rgba(91,155,181,0.06)',
                      border: '1px solid rgba(91,155,181,0.2)',
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                      <IconButton
                        size="small"
                        aria-label="Remove question"
                        onClick={() =>
                          updateTab(tabIndex, {
                            items: tab.items.filter((_, i) => i !== itemIndex),
                          })
                        }
                        disabled={tab.items.length <= 1}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                    <Stack spacing={1.5}>
                      <TextField
                        label="Question"
                        value={item.question}
                        onChange={(e) =>
                          updateItem(tabIndex, itemIndex, { question: e.target.value })
                        }
                        fullWidth
                      />
                      <TextField
                        label="Answer"
                        value={item.answer}
                        onChange={(e) =>
                          updateItem(tabIndex, itemIndex, { answer: e.target.value })
                        }
                        fullWidth
                        multiline
                        minRows={3}
                        helperText="Use a blank line between paragraphs"
                      />
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Paper>
          ))}
        </Stack>

        <Box sx={{ mt: 3 }}>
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
            {saving ? <CircularProgress size={18} /> : 'Save FAQ'}
          </Button>
          <Button
            component={Link}
            href="/faq"
            target="_blank"
            sx={{ ml: 1, textTransform: 'none', color: accentDark }}
          >
            Open FAQ page
          </Button>
        </Box>
      </Container>
    </>
  );
}
