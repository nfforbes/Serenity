'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add,
  Delete,
  Edit,
  ExpandMore,
  ArrowUpward,
  ArrowDownward,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const emptyTab = () => ({
  id: newId('tab'),
  label: '',
  description: '',
  active: true,
  showVideoLibrary: false,
  sections: [],
});

const emptySection = () => ({
  id: newId('section'),
  title: '',
  description: '',
  items: [],
});

const emptyItem = () => ({
  id: newId('item'),
  title: '',
  description: '',
  imageUrl: '',
  linkUrl: '',
  active: true,
});

function moveItem(list, index, direction) {
  const next = [...list];
  const target = index + direction;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export default function MembershipAreaContentEditor() {
  const [tabs, setTabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [tabDialog, setTabDialog] = useState({ open: false, index: -1, form: emptyTab() });
  const [sectionDialog, setSectionDialog] = useState({
    open: false,
    tabIndex: -1,
    index: -1,
    form: emptySection(),
  });
  const [itemDialog, setItemDialog] = useState({
    open: false,
    tabIndex: -1,
    sectionIndex: -1,
    index: -1,
    form: emptyItem(),
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/settings/membership-area');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setTabs(data.content?.tabs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const persist = async (nextTabs) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/settings/membership-area', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: {
            tabs: nextTabs.map((tab, i) => ({
              ...tab,
              sortOrder: i,
              sections: (tab.sections || []).map((section, si) => ({
                ...section,
                sortOrder: si,
                items: (section.items || []).map((item, ii) => ({
                  ...item,
                  sortOrder: ii,
                })),
              })),
            })),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setTabs(data.content?.tabs || []);
      setSuccess('Membership area content saved.');
      setTabDialog({ open: false, index: -1, form: emptyTab() });
      setSectionDialog({ open: false, tabIndex: -1, index: -1, form: emptySection() });
      setItemDialog({
        open: false,
        tabIndex: -1,
        sectionIndex: -1,
        index: -1,
        form: emptyItem(),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveTabForm = async () => {
    if (!tabDialog.form.label.trim()) {
      setError('Tab label is required');
      return;
    }
    const next =
      tabDialog.index >= 0
        ? tabs.map((t, i) =>
            i === tabDialog.index ? { ...t, ...tabDialog.form, sections: t.sections } : t
          )
        : [...tabs, { ...tabDialog.form, sections: [] }];
    await persist(next);
  };

  const saveSectionForm = async () => {
    const { tabIndex, index, form } = sectionDialog;
    if (tabIndex < 0) return;
    const next = tabs.map((tab, ti) => {
      if (ti !== tabIndex) return tab;
      const sections = [...(tab.sections || [])];
      if (index >= 0) {
        sections[index] = { ...sections[index], ...form, items: sections[index].items };
      } else {
        sections.push({ ...form, items: [] });
      }
      return { ...tab, sections };
    });
    await persist(next);
  };

  const saveItemForm = async () => {
    const { tabIndex, sectionIndex, index, form } = itemDialog;
    if (tabIndex < 0 || sectionIndex < 0) return;
    if (!form.title.trim()) {
      setError('Item title is required');
      return;
    }
    const next = tabs.map((tab, ti) => {
      if (ti !== tabIndex) return tab;
      const sections = (tab.sections || []).map((section, si) => {
        if (si !== sectionIndex) return section;
        const items = [...(section.items || [])];
        if (index >= 0) items[index] = { ...items[index], ...form };
        else items.push({ ...form });
        return { ...section, items };
      });
      return { ...tab, sections };
    });
    await persist(next);
  };

  if (loading) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <CircularProgress sx={{ color: accent }} />
      </Box>
    );
  }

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
          Configure tabs shown under Membership Area. Each tab can have sections with a
          description, and each section can have items with an image URL and description.
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setTabDialog({ open: true, index: -1, form: emptyTab() })}
          sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
        >
          New tab
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {tabs.length === 0 ? (
        <Alert severity="info">No tabs yet. Create one to get started.</Alert>
      ) : (
        <Stack spacing={1.5}>
          {tabs.map((tab, tabIndex) => (
            <Accordion
              key={tab.id}
              disableGutters
              sx={{
                border: '1px solid rgba(91, 155, 181, 0.25)',
                '&:before': { display: 'none' },
              }}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    flexWrap: 'wrap',
                    width: '100%',
                    pr: 1,
                  }}
                >
                  <Typography sx={{ fontWeight: 600, color: accentDark }}>
                    {tab.label}
                  </Typography>
                  <Chip
                    size="small"
                    label={tab.active ? 'Active' : 'Inactive'}
                    color={tab.active ? 'success' : 'default'}
                  />
                  {tab.showVideoLibrary && (
                    <Chip size="small" label="Video library" variant="outlined" />
                  )}
                  <Chip
                    size="small"
                    label={`${(tab.sections || []).length} sections`}
                    variant="outlined"
                  />
                  <Box sx={{ ml: 'auto', display: 'flex' }} onClick={(e) => e.stopPropagation()}>
                    <IconButton
                      size="small"
                      disabled={tabIndex === 0 || saving}
                      onClick={() => persist(moveItem(tabs, tabIndex, -1))}
                      aria-label="Move tab up"
                    >
                      <ArrowUpward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={tabIndex === tabs.length - 1 || saving}
                      onClick={() => persist(moveItem(tabs, tabIndex, 1))}
                      aria-label="Move tab down"
                    >
                      <ArrowDownward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() =>
                        setTabDialog({
                          open: true,
                          index: tabIndex,
                          form: {
                            id: tab.id,
                            label: tab.label,
                            description: tab.description || '',
                            active: tab.active !== false,
                            showVideoLibrary: Boolean(tab.showVideoLibrary),
                            sections: tab.sections || [],
                          },
                        })
                      }
                      aria-label="Edit tab"
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => {
                        if (!window.confirm(`Delete tab “${tab.label}”?`)) return;
                        persist(tabs.filter((_, i) => i !== tabIndex));
                      }}
                      aria-label="Delete tab"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                {tab.description && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2, whiteSpace: 'pre-wrap' }}
                  >
                    {tab.description}
                  </Typography>
                )}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() =>
                      setSectionDialog({
                        open: true,
                        tabIndex,
                        index: -1,
                        form: emptySection(),
                      })
                    }
                    sx={{ textTransform: 'none' }}
                  >
                    Add section
                  </Button>
                </Box>
                <Stack spacing={1.5}>
                  {(tab.sections || []).map((section, sectionIndex) => (
                    <Paper
                      key={section.id}
                      elevation={0}
                      sx={{
                        p: 2,
                        border: '1px solid rgba(91, 155, 181, 0.2)',
                        bgcolor: '#F5FAFC',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 1,
                          alignItems: 'flex-start',
                        }}
                      >
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: accentDark }}>
                            {section.title || 'Untitled section'}
                          </Typography>
                          {section.description && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}
                            >
                              {section.description}
                            </Typography>
                          )}
                        </Box>
                        <Box sx={{ display: 'flex', flexShrink: 0 }}>
                          <IconButton
                            size="small"
                            disabled={sectionIndex === 0 || saving}
                            onClick={() => {
                              const next = tabs.map((t, ti) =>
                                ti === tabIndex
                                  ? {
                                      ...t,
                                      sections: moveItem(t.sections || [], sectionIndex, -1),
                                    }
                                  : t
                              );
                              persist(next);
                            }}
                          >
                            <ArrowUpward fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            disabled={
                              sectionIndex === (tab.sections || []).length - 1 || saving
                            }
                            onClick={() => {
                              const next = tabs.map((t, ti) =>
                                ti === tabIndex
                                  ? {
                                      ...t,
                                      sections: moveItem(t.sections || [], sectionIndex, 1),
                                    }
                                  : t
                              );
                              persist(next);
                            }}
                          >
                            <ArrowDownward fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() =>
                              setSectionDialog({
                                open: true,
                                tabIndex,
                                index: sectionIndex,
                                form: {
                                  id: section.id,
                                  title: section.title || '',
                                  description: section.description || '',
                                  items: section.items || [],
                                },
                              })
                            }
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              if (!window.confirm('Delete this section and its items?')) return;
                              const next = tabs.map((t, ti) =>
                                ti === tabIndex
                                  ? {
                                      ...t,
                                      sections: (t.sections || []).filter(
                                        (_, i) => i !== sectionIndex
                                      ),
                                    }
                                  : t
                              );
                              persist(next);
                            }}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>

                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 1 }}>
                        <Button
                          size="small"
                          startIcon={<Add />}
                          onClick={() =>
                            setItemDialog({
                              open: true,
                              tabIndex,
                              sectionIndex,
                              index: -1,
                              form: emptyItem(),
                            })
                          }
                          sx={{ textTransform: 'none' }}
                        >
                          Add item
                        </Button>
                      </Box>

                      <Stack spacing={1}>
                        {(section.items || []).map((item, itemIndex) => (
                          <Paper
                            key={item.id}
                            elevation={0}
                            sx={{
                              p: 1.5,
                              bgcolor: '#fff',
                              border: '1px solid rgba(91, 155, 181, 0.15)',
                              display: 'flex',
                              gap: 1.5,
                              alignItems: 'flex-start',
                            }}
                          >
                            {item.imageUrl ? (
                              <Box
                                component="img"
                                src={item.imageUrl}
                                alt=""
                                sx={{
                                  width: 64,
                                  height: 64,
                                  objectFit: 'cover',
                                  borderRadius: 1,
                                  flexShrink: 0,
                                }}
                              />
                            ) : null}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                {item.title}
                              </Typography>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ whiteSpace: 'pre-wrap' }}
                              >
                                {item.description}
                              </Typography>
                              {!item.active && (
                                <Chip size="small" label="Inactive" sx={{ mt: 0.5 }} />
                              )}
                            </Box>
                            <Box sx={{ display: 'flex' }}>
                              <IconButton
                                size="small"
                                disabled={itemIndex === 0 || saving}
                                onClick={() => {
                                  const next = tabs.map((t, ti) => {
                                    if (ti !== tabIndex) return t;
                                    return {
                                      ...t,
                                      sections: (t.sections || []).map((s, si) =>
                                        si === sectionIndex
                                          ? {
                                              ...s,
                                              items: moveItem(s.items || [], itemIndex, -1),
                                            }
                                          : s
                                      ),
                                    };
                                  });
                                  persist(next);
                                }}
                              >
                                <ArrowUpward fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                disabled={
                                  itemIndex === (section.items || []).length - 1 || saving
                                }
                                onClick={() => {
                                  const next = tabs.map((t, ti) => {
                                    if (ti !== tabIndex) return t;
                                    return {
                                      ...t,
                                      sections: (t.sections || []).map((s, si) =>
                                        si === sectionIndex
                                          ? {
                                              ...s,
                                              items: moveItem(s.items || [], itemIndex, 1),
                                            }
                                          : s
                                      ),
                                    };
                                  });
                                  persist(next);
                                }}
                              >
                                <ArrowDownward fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setItemDialog({
                                    open: true,
                                    tabIndex,
                                    sectionIndex,
                                    index: itemIndex,
                                    form: {
                                      id: item.id,
                                      title: item.title || '',
                                      description: item.description || '',
                                      imageUrl: item.imageUrl || '',
                                      linkUrl: item.linkUrl || '',
                                      active: item.active !== false,
                                    },
                                  })
                                }
                              >
                                <Edit fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  if (!window.confirm('Delete this item?')) return;
                                  const next = tabs.map((t, ti) => {
                                    if (ti !== tabIndex) return t;
                                    return {
                                      ...t,
                                      sections: (t.sections || []).map((s, si) =>
                                        si === sectionIndex
                                          ? {
                                              ...s,
                                              items: (s.items || []).filter(
                                                (_, i) => i !== itemIndex
                                              ),
                                            }
                                          : s
                                      ),
                                    };
                                  });
                                  persist(next);
                                }}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </Box>
                          </Paper>
                        ))}
                        {(section.items || []).length === 0 && (
                          <Typography variant="body2" color="text.secondary">
                            No items in this section yet.
                          </Typography>
                        )}
                      </Stack>
                    </Paper>
                  ))}
                  {(tab.sections || []).length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No sections yet. Add a section, then add items with images.
                    </Typography>
                  )}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))}
        </Stack>
      )}

      {/* Tab dialog */}
      <Dialog
        open={tabDialog.open}
        onClose={() => setTabDialog((d) => ({ ...d, open: false }))}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{tabDialog.index >= 0 ? 'Edit tab' : 'New tab'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Tab label"
              value={tabDialog.form.label}
              onChange={(e) =>
                setTabDialog((d) => ({ ...d, form: { ...d.form, label: e.target.value } }))
              }
              fullWidth
              required
            />
            <TextField
              label="Tab description"
              value={tabDialog.form.description}
              onChange={(e) =>
                setTabDialog((d) => ({
                  ...d,
                  form: { ...d.form, description: e.target.value },
                }))
              }
              fullWidth
              multiline
              minRows={3}
              helperText="Shown at the top of the tab content"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={tabDialog.form.active}
                  onChange={(e) =>
                    setTabDialog((d) => ({
                      ...d,
                      form: { ...d.form, active: e.target.checked },
                    }))
                  }
                />
              }
              label="Active (visible to members)"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={tabDialog.form.showVideoLibrary}
                  onChange={(e) =>
                    setTabDialog((d) => ({
                      ...d,
                      form: { ...d.form, showVideoLibrary: e.target.checked },
                    }))
                  }
                />
              }
              label="Include video library under this tab"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setTabDialog((d) => ({ ...d, open: false }))}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveTabForm}
            disabled={saving || !tabDialog.form.label.trim()}
            sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Section dialog */}
      <Dialog
        open={sectionDialog.open}
        onClose={() => setSectionDialog((d) => ({ ...d, open: false }))}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {sectionDialog.index >= 0 ? 'Edit section' : 'New section'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Section title"
              value={sectionDialog.form.title}
              onChange={(e) =>
                setSectionDialog((d) => ({
                  ...d,
                  form: { ...d.form, title: e.target.value },
                }))
              }
              fullWidth
            />
            <TextField
              label="Section description"
              value={sectionDialog.form.description}
              onChange={(e) =>
                setSectionDialog((d) => ({
                  ...d,
                  form: { ...d.form, description: e.target.value },
                }))
              }
              fullWidth
              multiline
              minRows={4}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setSectionDialog((d) => ({ ...d, open: false }))}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveSectionForm}
            disabled={saving}
            sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Item dialog */}
      <Dialog
        open={itemDialog.open}
        onClose={() => setItemDialog((d) => ({ ...d, open: false }))}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{itemDialog.index >= 0 ? 'Edit item' : 'New item'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Title"
              value={itemDialog.form.title}
              onChange={(e) =>
                setItemDialog((d) => ({ ...d, form: { ...d.form, title: e.target.value } }))
              }
              fullWidth
              required
            />
            <TextField
              label="Description"
              value={itemDialog.form.description}
              onChange={(e) =>
                setItemDialog((d) => ({
                  ...d,
                  form: { ...d.form, description: e.target.value },
                }))
              }
              fullWidth
              multiline
              minRows={4}
            />
            <TextField
              label="Image URL"
              value={itemDialog.form.imageUrl}
              onChange={(e) =>
                setItemDialog((d) => ({
                  ...d,
                  form: { ...d.form, imageUrl: e.target.value },
                }))
              }
              fullWidth
              helperText="Paste a full image URL (https://…)"
            />
            {itemDialog.form.imageUrl ? (
              <Box
                component="img"
                src={itemDialog.form.imageUrl}
                alt="Preview"
                sx={{
                  maxWidth: '100%',
                  maxHeight: 160,
                  objectFit: 'contain',
                  borderRadius: 1,
                  border: '1px solid rgba(91, 155, 181, 0.25)',
                }}
              />
            ) : null}
            <TextField
              label="Link URL (optional)"
              value={itemDialog.form.linkUrl}
              onChange={(e) =>
                setItemDialog((d) => ({
                  ...d,
                  form: { ...d.form, linkUrl: e.target.value },
                }))
              }
              fullWidth
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={itemDialog.form.active}
                  onChange={(e) =>
                    setItemDialog((d) => ({
                      ...d,
                      form: { ...d.form, active: e.target.checked },
                    }))
                  }
                />
              }
              label="Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setItemDialog((d) => ({ ...d, open: false }))}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveItemForm}
            disabled={saving || !itemDialog.form.title.trim()}
            sx={{ textTransform: 'none', bgcolor: accent, '&:hover': { bgcolor: accentDark } }}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
