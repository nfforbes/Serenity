'use client';

import { Fab, Tooltip } from '@mui/material';
import { WhatsApp } from '@mui/icons-material';
import { useSiteBranding } from '../hooks/useSiteBranding';
import { useFeatureFlags } from '../hooks/useFeatureFlags';

export default function WhatsAppWidget() {
  const { whatsappHref } = useSiteBranding();
  const { isEnabled, loading } = useFeatureFlags();
  if (loading || !isEnabled('whatsappWidget') || !whatsappHref) return null;

  return (
    <Tooltip title="Message us on WhatsApp" placement="left" arrow>
      <Fab
        component="a"
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open WhatsApp chat with Serenitì by LuKaria"
        size="large"
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: 24 },
          bottom: {
            xs: 'calc(16px + env(safe-area-inset-bottom, 0px))',
            sm: 'calc(24px + env(safe-area-inset-bottom, 0px))',
          },
          zIndex: (theme) => theme.zIndex.modal - 1,
          backgroundColor: '#25D366',
          color: '#fff',
          boxShadow: '0 4px 14px rgba(37, 211, 102, 0.45)',
          '&:hover': {
            backgroundColor: '#20bd5a',
            boxShadow: '0 6px 20px rgba(37, 211, 102, 0.55)',
          },
        }}
      >
        <WhatsApp sx={{ fontSize: 32 }} />
      </Fab>
    </Tooltip>
  );
}
