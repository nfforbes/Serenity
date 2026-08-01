'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '../../../components/Header';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Typography,
} from '@mui/material';
import { CheckCircle, ErrorOutline } from '@mui/icons-material';

const accent = '#5B9BB5';
const accentDark = '#3D7A94';

function ResultInner() {
  const params = useSearchParams();
  const status = params.get('status');
  const oid = params.get('oid');
  const gatewayStatus = params.get('gatewayStatus');
  const approval = params.get('approval');
  const reason = params.get('reason');
  const processorCode = params.get('processorCode');
  const failRc = params.get('failRc');
  const hashOk = params.get('hashOk');
  const success = status === 'success';

  const hints = [];
  if (reason) {
    const r = reason.toLowerCase();
    if (r.includes('hosted') || r.includes('token') || r.includes('vault')) {
      hints.push(
        'Card saving (Data Vault) may not be enabled on this Scotia store. Try again with “Save my card” unchecked.'
      );
    }
    if (r.includes('hash') || r.includes('signature')) {
      hints.push(
        'Shared secret / Store ID may be incorrect. Recheck Admin → Payments against the Scotia test email.'
      );
    }
  }
  if (gatewayStatus === 'FAILED' && !reason) {
    hints.push(
      'Gateway status FAILED usually means a request field or hash problem (Store ID, shared secret, or optional save-card/token).'
    );
  }
  if (approval?.startsWith('N:')) {
    hints.push(
      'Approval code starts with N — the card was declined or the transaction was not approved. Try a Scotia test card (e.g. 4147463011110083) with any CVV and a future expiry.'
    );
  }
  if (hashOk === '0') {
    hints.push(
      'Response hash did not verify — confirm the Shared Secret in Admin → Payments matches Scotia exactly (including special characters).'
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 6, textAlign: 'center' }}>
      {success ? (
        <CheckCircle sx={{ fontSize: 64, color: '#34C759', mb: 2 }} />
      ) : (
        <ErrorOutline sx={{ fontSize: 64, color: '#FF3B30', mb: 2 }} />
      )}
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, color: accentDark }}>
        {success ? 'Payment successful' : 'Payment not completed'}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {success
          ? 'Thank you. Your payment was approved.'
          : 'The payment was declined, cancelled, or could not be processed.'}
      </Typography>

      {!success && (gatewayStatus || approval || reason || processorCode) && (
        <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
          {gatewayStatus && (
            <Typography variant="body2">
              <strong>Gateway status:</strong> {gatewayStatus}
            </Typography>
          )}
          {approval && (
            <Typography variant="body2">
              <strong>Approval code:</strong> {approval}
            </Typography>
          )}
          {reason && (
            <Typography variant="body2">
              <strong>Reason:</strong> {reason}
            </Typography>
          )}
          {processorCode && (
            <Typography variant="body2">
              <strong>Processor code:</strong> {processorCode}
            </Typography>
          )}
          {failRc && (
            <Typography variant="body2">
              <strong>Fail RC:</strong> {failRc}
            </Typography>
          )}
        </Alert>
      )}

      {!success && hints.length > 0 && (
        <Alert severity="info" sx={{ mb: 2, textAlign: 'left' }}>
          {hints.map((h) => (
            <Typography key={h} variant="body2" sx={{ mb: 0.5 }}>
              {h}
            </Typography>
          ))}
        </Alert>
      )}

      {oid && (
        <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
          Order ID: <strong>{oid}</strong>
          <br />
          Share this Order ID with the clinic / Scotia if they need to verify the
          transaction in the Virtual Terminal.
        </Alert>
      )}
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Button
          component={Link}
          href="/checkout"
          variant="contained"
          sx={{
            textTransform: 'none',
            bgcolor: accent,
            '&:hover': { bgcolor: accentDark },
          }}
        >
          {success ? 'Make another payment' : 'Try again'}
        </Button>
        <Button component={Link} href="/dashboard" sx={{ textTransform: 'none' }}>
          Dashboard
        </Button>
      </Box>
    </Container>
  );
}

export default function CheckoutResultPage() {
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
        <ResultInner />
      </Suspense>
    </>
  );
}
