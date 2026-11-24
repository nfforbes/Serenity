'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '../../components/Header';
import { useBasicAccess } from '../../hooks/useAccessControl';
import { useRequireFeature } from '../../hooks/useFeatureFlags';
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
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CreditCard, Lock } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function postToGateway(gatewayUrl, fields) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = gatewayUrl;
  form.style.display = 'none';
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

function CheckoutInner() {
  useBasicAccess();
  useRequireFeature('checkout');
  const searchParams = useSearchParams();
  const invoiceParam = searchParams.get('invoice');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [currency, setCurrency] = useState('840');
  const [offerings, setOfferings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [savedCards, setSavedCards] = useState([]);
  const [payments, setPayments] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const [mode, setMode] = useState('custom'); // invoice | offering | custom
  const [offeringId, setOfferingId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('Serenitì payment');
  const [couponCode, setCouponCode] = useState('');
  const [saveCard, setSaveCard] = useState(false);
  const [payMethod, setPayMethod] = useState('new');
  const [hosteddataid, setHosteddataid] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = invoiceParam
        ? `?invoice=${encodeURIComponent(invoiceParam)}`
        : '';
      const res = await fetch(`/api/payments/checkout${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setEnabled(Boolean(data.enabled));
      setCurrency(data.currency || '840');
      setOfferings(data.offerings || []);
      setInvoices(data.invoices || []);
      setSavedCards(data.savedCards || []);
      setPayments(data.payments || []);

      if (data.invoice) {
        setSelectedInvoice(data.invoice);
        setMode('invoice');
        if (data.invoice.couponCode) setCouponCode(data.invoice.couponCode);
      } else if ((data.invoices || []).length) {
        setMode('invoice');
        setSelectedInvoice(data.invoices[0]);
      } else if ((data.offerings || []).length) {
        setMode('offering');
        setOfferingId(data.offerings[0].id);
      }

      if ((data.savedCards || []).length) {
        setHosteddataid(data.savedCards[0].hosteddataid);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [invoiceParam]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedOffering = offerings.find((o) => o.id === offeringId);
  const currencyLabel =
    currency === '840' ? 'USD' : currency === '388' ? 'JMD' : currency;

  const handlePay = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const body = {
        saveCard: payMethod === 'new' ? saveCard : false,
        hosteddataid: payMethod === 'saved' ? hosteddataid : undefined,
        couponCode: couponCode.trim() || undefined,
      };
      if (mode === 'invoice') {
        body.invoiceId = selectedInvoice?.id;
        body.invoiceNumber = selectedInvoice?.invoiceNumber;
      } else if (mode === 'offering') {
        body.offeringId = offeringId;
      } else {
        body.amount = Number(amount);
        body.description = description || 'Serenitì payment';
      }

      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');

      postToGateway(data.gatewayUrl, data.fields);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      setSubmitting(false);
    }
  };

  const removeCard = async (id) => {
    try {
      await fetch('/api/payments/saved-cards', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <CreditCard sx={{ color: accent }} />
        <Typography variant="h4" sx={{ fontWeight: 700, color: accentDark }}>
          Pay online
        </Typography>
      </Stack>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Secure credit card checkout via Scotiabank / Fiserv Hosted Payment Page.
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
      ) : !enabled ? (
        <Alert severity="info">
          Online card payments are not enabled yet. Please use the payment options on
          the Info page, or contact the clinic.
        </Alert>
      ) : (
        <Stack spacing={3}>
          <Paper
            elevation={0}
            sx={{ p: 3, border: '1px solid rgba(91, 155, 181, 0.25)' }}
          >
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
              What are you paying for?
            </Typography>

            <RadioGroup
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              sx={{ mb: 2 }}
            >
              {invoices.length > 0 && (
                <FormControlLabel
                  value="invoice"
                  control={<Radio />}
                  label="Doctor invoice"
                />
              )}
              {offerings.length > 0 && (
                <FormControlLabel
                  value="offering"
                  control={<Radio />}
                  label="Membership plan"
                />
              )}
              <FormControlLabel
                value="custom"
                control={<Radio />}
                label="Custom amount"
              />
            </RadioGroup>

            {mode === 'invoice' && invoices.length > 0 && (
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel id="invoice-label">Invoice</InputLabel>
                <Select
                  labelId="invoice-label"
                  label="Invoice"
                  value={selectedInvoice?.id || ''}
                  onChange={(e) => {
                    const inv = invoices.find((i) => i.id === e.target.value);
                    setSelectedInvoice(inv || null);
                    if (inv?.couponCode) setCouponCode(inv.couponCode);
                  }}
                >
                  {(selectedInvoice &&
                  !invoices.find((i) => i.id === selectedInvoice.id)
                    ? [selectedInvoice, ...invoices]
                    : invoices
                  ).map((inv) => (
                    <MenuItem key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} — {currencyLabel}{' '}
                      {Number(inv.total).toFixed(2)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {mode === 'offering' && offerings.length > 0 && (
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel id="offering-label">Plan</InputLabel>
                <Select
                  labelId="offering-label"
                  label="Plan"
                  value={offeringId}
                  onChange={(e) => setOfferingId(e.target.value)}
                >
                  {offerings.map((o) => (
                    <MenuItem key={o.id} value={o.id}>
                      {o.name} — {currencyLabel} {Number(o.priceAmount).toFixed(2)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {mode === 'custom' && (
              <Stack spacing={2} sx={{ mb: 2 }}>
                <TextField
                  label={`Amount (${currencyLabel})`}
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputProps={{ min: 0.01, step: '0.01' }}
                  fullWidth
                  required
                />
                <TextField
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  fullWidth
                />
              </Stack>
            )}

            {mode !== 'invoice' && (
              <TextField
                label="Coupon code (optional)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                fullWidth
                sx={{ mb: 2 }}
              />
            )}

            {mode === 'invoice' && selectedInvoice?.couponCode && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Coupon {selectedInvoice.couponCode} already applied
                {selectedInvoice.discountAmount
                  ? ` (−${Number(selectedInvoice.discountAmount).toFixed(2)})`
                  : ''}
              </Alert>
            )}

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
              Payment method
            </Typography>
            <RadioGroup
              value={payMethod}
              onChange={(e) => {
                setPayMethod(e.target.value);
                if (e.target.value === 'saved') setSaveCard(false);
              }}
            >
              <FormControlLabel
                value="new"
                control={<Radio />}
                label="Pay with a new card"
              />
              {savedCards.length > 0 && (
                <FormControlLabel
                  value="saved"
                  control={<Radio />}
                  label="Use a saved card"
                />
              )}
            </RadioGroup>

            {payMethod === 'new' && (
              <FormControlLabel
                sx={{ mt: 1, display: 'flex', alignItems: 'flex-start' }}
                control={
                  <Checkbox
                    checked={saveCard}
                    onChange={(e) => setSaveCard(e.target.checked)}
                  />
                }
                label={
                  <Box>
                    <Typography variant="body2">
                      Save my card for future payments
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Stored in the bank Data Vault, not on this website.
                    </Typography>
                  </Box>
                }
              />
            )}

            {payMethod === 'saved' && (
              <FormControl fullWidth sx={{ mt: 1 }}>
                <InputLabel id="saved-card-label">Saved card</InputLabel>
                <Select
                  labelId="saved-card-label"
                  label="Saved card"
                  value={hosteddataid}
                  onChange={(e) => setHosteddataid(e.target.value)}
                >
                  {savedCards.map((c) => (
                    <MenuItem key={c.id} value={c.hosteddataid}>
                      {(c.cardBrand || 'Card').toString()} ···· {c.cardLast4 || '****'}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <Box sx={{ mt: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {mode === 'invoice' && selectedInvoice
                  ? `Total: ${currencyLabel} ${Number(selectedInvoice.total).toFixed(2)}`
                  : mode === 'offering' && selectedOffering
                    ? `Total: ${currencyLabel} ${Number(selectedOffering.priceAmount).toFixed(2)}`
                    : amount
                      ? `Total: ${currencyLabel} ${Number(amount).toFixed(2)}`
                      : 'Enter an amount to continue'}
              </Typography>
              <Button
                variant="contained"
                fullWidth
                disabled={
                  submitting ||
                  (mode === 'custom' && (!amount || Number(amount) <= 0)) ||
                  (mode === 'offering' && !offeringId) ||
                  (mode === 'invoice' && !selectedInvoice) ||
                  (payMethod === 'saved' && !hosteddataid)
                }
                startIcon={<Lock />}
                onClick={handlePay}
                sx={{
                  textTransform: 'none',
                  py: 1.25,
                  bgcolor: accent,
                  '&:hover': { bgcolor: accentDark },
                }}
              >
                {submitting ? 'Redirecting to secure payment…' : 'Continue to payment'}
              </Button>
            </Box>
          </Paper>

          {savedCards.length > 0 && (
            <Paper
              elevation={0}
              sx={{ p: 2, border: '1px solid rgba(91, 155, 181, 0.2)' }}
            >
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Saved cards
              </Typography>
              <Stack spacing={1}>
                {savedCards.map((c) => (
                  <Stack
                    key={c.id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography variant="body2">
                      {(c.cardBrand || 'Card').toString()} ···· {c.cardLast4 || '****'}
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => removeCard(c.id)}
                      sx={{ textTransform: 'none' }}
                    >
                      Remove
                    </Button>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          )}

          {payments.length > 0 && (
            <Paper elevation={0} sx={{ p: 2, border: '1px solid rgba(0,0,0,0.08)' }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Recent payments
              </Typography>
              <Stack spacing={1}>
                {payments.slice(0, 5).map((p) => (
                  <Typography key={p.id} variant="body2" color="text.secondary">
                    {p.status.toUpperCase()} · {currencyLabel}{' '}
                    {Number(p.amount).toFixed(2)}
                    {p.invoiceNumber ? ` · ${p.invoiceNumber}` : ''}
                    {p.description ? ` · ${p.description}` : ''}
                  </Typography>
                ))}
              </Stack>
            </Paper>
          )}
        </Stack>
      )}
    </Container>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <Header />
      <Suspense
        fallback={
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: accent }} />
          </Box>
        }
      >
        <CheckoutInner />
      </Suspense>
    </>
  );
}
