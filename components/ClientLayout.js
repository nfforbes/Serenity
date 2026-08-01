'use client';

import Footer from './Footer';
import NavigationDrawer from './NavigationDrawer';
import { NavigationDrawerProvider } from './NavigationDrawerContext';
import { Box } from '@mui/material';
import { usePathname } from 'next/navigation';
import { isMarketingPublicSurface } from '../lib/public-paths';

/**
 * App shell: on authenticated routes the permanent mini drawer sits beside
 * page content (pushes layout). Marketing routes keep a simple full-width column.
 */
export default function ClientLayout({ children }) {
  const pathname = usePathname() || '';
  const isMarketing = isMarketingPublicSurface(pathname);

  if (isMarketing) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Box sx={{ flex: 1 }}>{children}</Box>
        <Footer />
      </Box>
    );
  }

  return (
    <NavigationDrawerProvider>
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          alignItems: 'stretch',
        }}
      >
        <NavigationDrawer />
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            height: '100vh',
            maxHeight: '100vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* flexShrink: 0 so page content is not crushed; footer stays below in document flow */}
          <Box sx={{ flex: '1 0 auto' }}>{children}</Box>
          <Box sx={{ flexShrink: 0 }}>
            <Footer />
          </Box>
        </Box>
      </Box>
    </NavigationDrawerProvider>
  );
}
