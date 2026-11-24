'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Print } from '@mui/icons-material';

function currencyLabel(code) {
  if (code === '840') return 'USD';
  if (code === '388') return 'JMD';
  return code || '';
}

export default function PrintInvoicePage() {
  const params = useParams();
  const id = params?.id;
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/admin/invoices/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load');
        setInvoice(data.invoice);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !invoice) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography color="error">{error || 'Invoice not found'}</Typography>
      </Container>
    );
  }

  const p = invoice.patient || {};
  const cur = currencyLabel(invoice.currency);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mb: 3,
          '@media print': { display: 'none' },
        }}
      >
        <Button startIcon={<Print />} onClick={() => window.print()} sx={{ textTransform: 'none' }}>
          Print
        </Button>
      </Box>

      <Box sx={{ bgcolor: '#fff', color: '#111', p: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
          Serenitì by LuKaria
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Invoice
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Typography variant="overline">Bill to</Typography>
            <Typography fontWeight={600}>{p.name || '—'}</Typography>
            {p.email && <Typography variant="body2">{p.email}</Typography>}
            {p.phone && <Typography variant="body2">{p.phone}</Typography>}
            {(p.address || p.parish) && (
              <Typography variant="body2">
                {[p.address, p.parish].filter(Boolean).join(', ')}
              </Typography>
            )}
            {p.dateOfBirth && (
              <Typography variant="body2">DOB: {p.dateOfBirth}</Typography>
            )}
          </Box>
          <Box sx={{ textAlign: { sm: 'right' } }}>
            <Typography variant="body2">
              <strong>Invoice #</strong> {invoice.invoiceNumber}
            </Typography>
            <Typography variant="body2">
              <strong>Date</strong>{' '}
              {invoice.createdAt
                ? new Date(invoice.createdAt).toLocaleDateString()
                : '—'}
            </Typography>
            {invoice.dueDate && (
              <Typography variant="body2">
                <strong>Due</strong> {invoice.dueDate}
              </Typography>
            )}
            <Typography variant="body2">
              <strong>Status</strong> {invoice.status}
            </Typography>
            {invoice.createdByName && (
              <Typography variant="body2">
                <strong>From</strong> {invoice.createdByName}
              </Typography>
            )}
          </Box>
        </Box>

        <Table size="small" sx={{ mb: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Unit</TableCell>
              <TableCell align="right">Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(invoice.lineItems || []).map((item, i) => (
              <TableRow key={i}>
                <TableCell>{item.description}</TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell align="right">
                  {cur} {Number(item.unitPrice).toFixed(2)}
                </TableCell>
                <TableCell align="right">
                  {cur} {Number(item.amount).toFixed(2)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Box sx={{ maxWidth: 280, ml: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2">Subtotal</Typography>
            <Typography variant="body2">
              {cur} {Number(invoice.subtotal).toFixed(2)}
            </Typography>
          </Box>
          {invoice.discountAmount > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2">
                Discount{invoice.couponCode ? ` (${invoice.couponCode})` : ''}
              </Typography>
              <Typography variant="body2">
                −{cur} {Number(invoice.discountAmount).toFixed(2)}
              </Typography>
            </Box>
          )}
          <Divider sx={{ my: 1 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography fontWeight={700}>Total due</Typography>
            <Typography fontWeight={700}>
              {cur} {Number(invoice.total).toFixed(2)}
            </Typography>
          </Box>
        </Box>

        {invoice.notes && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="overline">Notes</Typography>
            <Typography variant="body2">{invoice.notes}</Typography>
          </Box>
        )}

        {invoice.status === 'sent' && (
          <Typography variant="caption" display="block" sx={{ mt: 4 }} color="text.secondary">
            Pay online: /checkout?invoice={invoice.invoiceNumber}
          </Typography>
        )}
      </Box>
    </Container>
  );
}
