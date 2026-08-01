'use client';

import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Paper,
  Button,
  Chip,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';

const AdminConsentForms = ({
  consentForms,
  consentFormsLoading,
  consentFormsError,
  onToggleConsentForm,
  onUnlockConsentForm,
  onViewConsentForm,
  formatDateTime,
  customForms = [],
  customFormsLoading = false,
  onToggleCustomForm,
  onUnlockCustomForm,
  onViewCustomForm,
}) => {
  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Consent Forms Management
            </Typography>

            {consentFormsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
                <Typography variant="body2" sx={{ ml: 2 }}>
                  Loading consent forms...
                </Typography>
              </Box>
            ) : consentFormsError ? (
              <Alert severity="error" sx={{ mb: 2 }}>
                Error loading consent forms: {consentFormsError}
              </Alert>
            ) : !consentForms || Object.keys(consentForms).length === 0 ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                No built-in consent forms found for this user.
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {Object.entries(consentForms).map(([formType, form]) => (
                  <Grid item xs={12} md={6} lg={4} key={formType}>
                    <Paper elevation={2} sx={{ p: 2, height: '100%' }}>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          mb: 2,
                        }}
                      >
                        <Typography variant="h6" sx={{ textTransform: 'capitalize' }}>
                          {formType.replace(/([A-Z])/g, ' $1').trim()}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {form && (
                            <>
                              <Chip
                                label={form.available ? 'Enabled' : 'Disabled'}
                                color={form.available ? 'success' : 'default'}
                                size="small"
                              />
                              {form.complete && (
                                <Chip label="Completed" color="success" size="small" />
                              )}
                            </>
                          )}
                        </Box>
                      </Box>

                      {form ? (
                        <>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Status: {form.available ? 'Active' : 'Inactive'}
                          </Typography>

                          {form.createdAt && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Created: {formatDateTime(form.createdAt)}
                            </Typography>
                          )}

                          {form.updatedAt && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Updated: {formatDateTime(form.updatedAt)}
                            </Typography>
                          )}

                          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            <Button
                              variant="outlined"
                              size="small"
                              color="primary"
                              onClick={() => onViewConsentForm(formType, form)}
                            >
                              View
                            </Button>
                            <Button
                              variant={form.available ? 'outlined' : 'contained'}
                              size="small"
                              color={form.available ? 'error' : 'success'}
                              onClick={() => onToggleConsentForm(formType, !form.available)}
                            >
                              {form.available ? 'Disable' : 'Enable'}
                            </Button>
                            <Button
                              variant="outlined"
                              size="small"
                              color="secondary"
                              onClick={() => onUnlockConsentForm(formType)}
                            >
                              {form.complete ? 'Unlock' : 'Lock'}
                            </Button>
                          </Box>
                        </>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          No {formType} consent form found
                        </Typography>
                      )}
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" gutterBottom>
              Custom Consent Templates
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Assignable templates (not marked required-for-all). Enable them for this patient to sign.
            </Typography>

            {customFormsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : customForms.length === 0 ? (
              <Alert severity="info">
                No assignable custom templates. Create templates under Consent Templates, or mark them as
                required for all patients.
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {customForms.map((item) => (
                  <Grid item xs={12} md={6} lg={4} key={item.templateId}>
                    <Paper elevation={2} sx={{ p: 2, height: '100%' }}>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          mb: 1,
                        }}
                      >
                        <Typography variant="h6">{item.name}</Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Chip
                            label={item.available ? 'Enabled' : 'Disabled'}
                            color={item.available ? 'success' : 'default'}
                            size="small"
                          />
                          {item.complete && (
                            <Chip label="Completed" color="success" size="small" />
                          )}
                        </Box>
                      </Box>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          whiteSpace: 'pre-wrap',
                          maxHeight: 72,
                          overflow: 'hidden',
                          mb: 2,
                        }}
                      >
                        {item.bodyText}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={!item.response}
                          onClick={() =>
                            onViewCustomForm?.({
                              ...item.response,
                              name: item.name,
                              bodyText: item.bodyText,
                              type: 'custom',
                            })
                          }
                        >
                          View
                        </Button>
                        <Button
                          variant={item.available ? 'outlined' : 'contained'}
                          size="small"
                          color={item.available ? 'error' : 'success'}
                          onClick={() =>
                            onToggleCustomForm?.(item.templateId, !item.available)
                          }
                        >
                          {item.available ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          color="secondary"
                          disabled={!item.response}
                          onClick={() =>
                            onUnlockCustomForm?.(item.templateId, !item.complete)
                          }
                        >
                          {item.complete ? 'Unlock' : 'Lock'}
                        </Button>
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};

export default AdminConsentForms;
