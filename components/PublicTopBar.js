'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { Login } from '@mui/icons-material';

export default function PublicTopBar() {
  const { user, isLoading } = useUser();

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 48,
        left: 0,
        right: 0,
        height: 64,
        backgroundColor: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 3,
        zIndex: 1000,
        borderBottom: '1px solid rgba(91, 155, 181, 0.2)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box
          component="img"
          src="/images/Lukaria_logo_small.webp"
          alt="Lukaria Logo"
          sx={{
            width: 48,
            height: 48,
            objectFit: 'contain',
            display: { xs: 'none', sm: 'block' },
          }}
        />
        <Typography variant="h5" component="span" className="Serenity_logo">
          Serenity
        </Typography>
        <Typography variant="body1" component="span" className="serenity_post_script">
          by LuKaria
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {isLoading ? (
          <CircularProgress size={24} sx={{ color: '#5B9BB5' }} />
        ) : !user ? (
          <Button
            onClick={() => (window.location.href = '/api/auth/login')}
            variant="contained"
            startIcon={<Login />}
            sx={{
              textTransform: 'none',
              backgroundColor: '#5B9BB5',
              color: '#ffffff',
              minWidth: { xs: 'auto', sm: '64px' },
              px: { xs: 1, sm: 2 },
              '&:hover': { backgroundColor: '#3D7A94' },
            }}
          >
            Sign-up/Login
          </Button>
        ) : (
          <Button
            onClick={() => (window.location.href = `${process.env.AUTH0_BASE_URL}/api/auth/logout`)}
            variant="outlined"
            sx={{
              textTransform: 'none',
              borderColor: '#5B9BB5',
              color: '#5B9BB5',
              minWidth: { xs: 'auto', sm: '64px' },
              px: { xs: 1, sm: 2 },
              '&:hover': {
                borderColor: '#5B9BB5',
                backgroundColor: 'rgba(91, 155, 181, 0.1)',
              },
            }}
          >
            Logout
          </Button>
        )}
      </Box>
    </Box>
  );
}

