'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '../../../components/Header';
import { useAdminAccess } from '../../../hooks/useAccessControl';
import {
  Alert,
  Autocomplete,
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
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add,
  Delete,
  Print,
  ReceiptLong,
  ContentCopy,
  LocalOffer,
} from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function currencyLabel(code) {
  if (code === '840') return 'USD';
  if (code === '388') return 'JMD';
  return code || '';
}

export default function AdminInvoicesPage() {
  useAdminAccess();
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Patient search
  const [patientQuery, setPatientQuery] = useState('');
  const [patientOptions, setPatientOptions] = useState([]);
  const [patientLoading, setPatientLoading] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientInfo, setPatientInfo] = useState(null);

  // Invoice form
  const [lineItems, setLineItems] = useState([
    { description: 'Consultation', quantity: 1, unitPrice: '' },
  ]);
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [attachCoupon, setAttachCoupon] = useState(false);
  const [couponType, setCouponType] = useState('percent');
  const [couponValue, setCouponValue] = useState('10');
  const [couponCode, setCouponCode] = useState('');
  const [couponMaxUses, setCouponMaxUses] = useState('1');

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/invoices?mine=true');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setInvoices(data.invoices || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  // Debounced patient search
  useEffect(() => {
    if (patientQuery.trim().length < 2) {
      setPatientOptions([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setPatientLoading(true);
      try {
        const res = await fetch(
          `/api/admin/users?search=${encodeURIComponent(patientQuery)}&per_page=15`
        );
        const data = await res.json();
        if (!cancelled) {
          setPatientOptions(data.users || []);
        }
      } catch {
        if (!cancelled) setPatientOptions([]);
      } finally {
        if (!cancelled) setPatientLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [patientQuery]);

  const loadPatientInfo = async (userId) => {
    try {
      const res = await fetch(
        `/api/admin/invoices/patient-info?userId=${encodeURIComponent(userId)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load patient');
      setPatientInfo(data.patient);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      setPatientInfo(null);
    }
  };

  const openCreate = () => {
    setSelectedPatient(null);
    setPatientInfo(null);
    setPatientQuery('');
    setLineItems([{ description: 'Consultation', quantity: 1, unitPrice: '' }]);
    setNotes('');
    setDueDate('');
    setAttachCoupon(false);
    setCouponType('percent');
    setCouponValue('10');
    setCouponCode('');
    setCouponMaxUses('1');
    setDialogOpen(true);
  };

  const updateLine = (index, field, value) => {
    setLineItems((items) =>
      items.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const subtotal = lineItems.reduce((sum, item) => {
    const q = Number(item.quantity) || 0;
    const p = Number(item.unitPrice) || 0;
    return sum + q * p;
  }, 0);

  const handleCreate = async () => {
    if (!selectedPatient?.user_id) {
      setFeedback({ type: 'error', message: 'Select a patient' });
      return;
    }
    if (!lineItems.some((i) => Number(i.unitPrice) > 0)) {
      setFeedback({ type: 'error', message: 'Add at least one priced line item' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const body = {
        patientId: selectedPatient.user_id,
        lineItems: lineItems.map((i) => ({
          description: i.description,
          quantity: Number(i.quantity) || 1,
          unitPrice: Number(i.unitPrice) || 0,
        })),
        notes,
        dueDate: dueDate || null,
      };
      if (attachCoupon) {
        body.createCoupon = {
          code: couponCode.trim() || undefined,
          type: couponType,
          value: Number(couponValue),
          maxUses: Number(couponMaxUses) || 1,
        };
      }

      const res = await fetch('/api/admin/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create');

      setDialogOpen(false);
      setFeedback({
        type: 'success',
        message: data.coupon
          ? `Invoice ${data.invoice.invoiceNumber} created with coupon ${data.coupon.code}`
          : `Invoice ${data.invoice.invoiceNumber} created`,
      });
      await loadInvoices();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const copyPayLink = async (inv) => {
    const url = `${window.location.origin}/checkout?invoice=${encodeURIComponent(inv.invoiceNumber)}`;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ type: 'success', message: 'Patient pay link copied' });
    } catch {
      setFeedback({ type: 'error', message: 'Could not copy' });
    }
  };

  const voidInv = async (id) => {
    if (!window.confirm('Void this invoice?')) return;
    try {
      const res = await fetch(`/api/admin/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'void' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      await loadInvoices();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <ReceiptLong sx={{ color: accent }} />
              <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
                Invoices
              </Typography>
            </Stack>
            <Typography color="text.secondary">
              Create patient invoices, attach coupon codes, and share a pay link.
            </Typography>
          </Box>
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
            New invoice
          </Button>
        </Stack>

        {feedback && (
          <Alert
            severity={feedback.type}
            sx={{ mb: 2 }}
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: accent }} />
          </Box>
        ) : invoices.length === 0 ? (
          <Paper
            elevation={0}
            sx={{ p: 4, textAlign: 'center', border: '1px solid rgba(91,155,181,0.25)' }}
          >
            <Typography color="text.secondary">No invoices yet.</Typography>
          </Paper>
        ) : (
          <Paper elevation={0} sx={{ border: '1px solid rgba(91,155,181,0.2)' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Invoice</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Coupon</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {inv.invoiceNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {inv.createdAt
                          ? new Date(inv.createdAt).toLocaleDateString()
                          : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {inv.patient?.name || '—'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {inv.patient?.email || ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {currencyLabel(inv.currency)} {Number(inv.total).toFixed(2)}
                      {inv.discountAmount > 0 && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          Disc. {Number(inv.discountAmount).toFixed(2)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {inv.couponCode ? (
                        <Chip size="small" icon={<LocalOffer />} label={inv.couponCode} />
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={inv.status}
                        color={
                          inv.status === 'paid'
                            ? 'success'
                            : inv.status === 'void'
                              ? 'default'
                              : 'primary'
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        component={Link}
                        href={`/admin/invoices/${inv.id}/print`}
                        target="_blank"
                        size="small"
                        title="Print"
                      >
                        <Print fontSize="small" />
                      </IconButton>
                      {inv.status === 'sent' && (
                        <>
                          <IconButton
                            size="small"
                            onClick={() => copyPayLink(inv)}
                            title="Copy pay link"
                          >
                            <ContentCopy fontSize="small" />
                          </IconButton>
                          <Button
                            size="small"
                            onClick={() => voidInv(inv.id)}
                            sx={{ textTransform: 'none' }}
                          >
                            Void
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        )}

        <Dialog
          open={dialogOpen}
          onClose={() => !saving && setDialogOpen(false)}
          fullWidth
          maxWidth="md"
        >
          <DialogTitle>New invoice</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <Autocomplete
                options={patientOptions}
                loading={patientLoading}
                getOptionLabel={(o) =>
                  o ? `${o.name || 'Unnamed'} (${o.email || o.user_id})` : ''
                }
                value={selectedPatient}
                onChange={(_, value) => {
                  setSelectedPatient(value);
                  if (value?.user_id) loadPatientInfo(value.user_id);
                  else setPatientInfo(null);
                }}
                onInputChange={(_, value, reason) => {
                  if (reason === 'input') setPatientQuery(value);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select patient"
                    placeholder="Search by name or email"
                    helperText="Patient profile details fill in automatically"
                  />
                )}
              />

              {patientInfo && (
                <Paper
                  elevation={0}
                  sx={{ p: 2, bgcolor: 'rgba(91,155,181,0.08)', borderRadius: 1 }}
                >
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Bill to
                  </Typography>
                  <Typography variant="body2">
                    <strong>{patientInfo.name}</strong>
                  </Typography>
                  {patientInfo.email && (
                    <Typography variant="body2">{patientInfo.email}</Typography>
                  )}
                  {patientInfo.phone && (
                    <Typography variant="body2">{patientInfo.phone}</Typography>
                  )}
                  {(patientInfo.address || patientInfo.parish) && (
                    <Typography variant="body2">
                      {[patientInfo.address, patientInfo.parish]
                        .filter(Boolean)
                        .join(', ')}
                    </Typography>
                  )}
                  {patientInfo.dateOfBirth && (
                    <Typography variant="caption" color="text.secondary">
                      DOB: {patientInfo.dateOfBirth}
                    </Typography>
                  )}
                </Paper>
              )}

              <Divider />
              <Typography variant="subtitle2">Line items</Typography>
              {lineItems.map((item, idx) => (
                <Stack
                  key={idx}
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  alignItems={{ sm: 'center' }}
                >
                  <TextField
                    label="Description"
                    value={item.description}
                    onChange={(e) => updateLine(idx, 'description', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Qty"
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                    sx={{ width: { sm: 90 } }}
                    size="small"
                    inputProps={{ min: 1 }}
                  />
                  <TextField
                    label="Unit price"
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => updateLine(idx, 'unitPrice', e.target.value)}
                    sx={{ width: { sm: 140 } }}
                    size="small"
                    inputProps={{ min: 0, step: '0.01' }}
                  />
                  <IconButton
                    disabled={lineItems.length <= 1}
                    onClick={() =>
                      setLineItems((items) => items.filter((_, i) => i !== idx))
                    }
                  >
                    <Delete />
                  </IconButton>
                </Stack>
              ))}
              <Button
                size="small"
                startIcon={<Add />}
                onClick={() =>
                  setLineItems((items) => [
                    ...items,
                    { description: '', quantity: 1, unitPrice: '' },
                  ])
                }
                sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
              >
                Add line
              </Button>
              <Typography variant="body2" fontWeight={600}>
                Subtotal: {subtotal.toFixed(2)}
              </Typography>

              <TextField
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                fullWidth
                multiline
                minRows={2}
              />
              <TextField
                label="Due date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ maxWidth: 220 }}
              />

              <Divider />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={attachCoupon}
                    onChange={(e) => setAttachCoupon(e.target.checked)}
                  />
                }
                label="Create a coupon code for this invoice"
              />
              {attachCoupon && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    label="Code (optional)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Auto-generated if blank"
                    size="small"
                    fullWidth
                  />
                  <FormControl size="small" sx={{ minWidth: 120 }}>
                    <InputLabel>Type</InputLabel>
                    <Select
                      label="Type"
                      value={couponType}
                      onChange={(e) => setCouponType(e.target.value)}
                    >
                      <MenuItem value="percent">Percent %</MenuItem>
                      <MenuItem value="fixed">Fixed amount</MenuItem>
                    </Select>
                  </FormControl>
                  <TextField
                    label="Value"
                    type="number"
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    size="small"
                    sx={{ width: 100 }}
                  />
                  <TextField
                    label="Max uses"
                    type="number"
                    value={couponMaxUses}
                    onChange={(e) => setCouponMaxUses(e.target.value)}
                    size="small"
                    sx={{ width: 100 }}
                  />
                </Stack>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => setDialogOpen(false)}
              disabled={saving}
              sx={{ textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleCreate}
              disabled={saving}
              sx={{
                textTransform: 'none',
                bgcolor: accent,
                '&:hover': { bgcolor: accentDark },
              }}
            >
              {saving ? <CircularProgress size={18} /> : 'Create invoice'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </>
  );
}
