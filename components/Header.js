'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useState, useEffect } from 'react';
import { useAppDispatch } from '../store/hooks';
import { fetchProfile } from '../store/slices/profileSlice';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  Button,
  CircularProgress,
} from '@mui/material';
import { LogoutOutlined, Person } from '@mui/icons-material';

const APP_BAR_HEIGHT = 64;

export default function Header() {
  const { user, isLoading } = useUser();
  const [mounted, setMounted] = useState(false);
  const dispatch = useAppDispatch();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user && mounted) {
      dispatch(fetchProfile());
    }
  }, [user, mounted, dispatch]);

  return (
    <AppBar
      position="sticky"
      elevation={1}
      sx={{
        top: 0,
        backgroundColor: '#ffffff',
        borderBottom: '1px solid rgba(91, 155, 181, 0.2)',
        zIndex: 1100,
      }}
    >
      <Toolbar
        sx={{
          justifyContent: 'space-between',
          px: 3,
          minHeight: { xs: 56, sm: APP_BAR_HEIGHT },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            component="img"
            src="/images/LuKaria_logo_small.png"
            alt="LuKaria Logo"
            sx={{
              width: 48,
              height: 48,
              objectFit: 'contain',
              display: { xs: 'none', sm: 'block' },
            }}
          />
          <Typography variant="h5" component="span" className="Serenity_logo">
            Serenitì
          </Typography>
          <Typography variant="body1" component="span" className="serenity_post_script">
            by LuKaria
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minHeight: 32 }}>
          {!mounted || isLoading ? (
            <CircularProgress size={24} sx={{ color: '#5B9BB5' }} />
          ) : user ? (
            <>
              <Avatar src={user.picture} alt={user.name} sx={{ width: 32, height: 32 }}>
                <Person />
              </Avatar>
              <Typography
                variant="body2"
                sx={{ display: { xs: 'none', sm: 'block' }, color: '#5B9BB5' }}
              >
                {user.name}
              </Typography>
              <Button
                variant="outlined"
                startIcon={<LogoutOutlined />}
                href={`${process.env.AUTH0_BASE_URL}/api/auth/logout`}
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
                <Box sx={{ display: { xs: 'none', sm: 'block' } }}>Log Out</Box>
              </Button>
            </>
          ) : (
            <CircularProgress size={24} sx={{ color: '#5B9BB5' }} />
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
