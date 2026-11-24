'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import {
  Box,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

import { MENTAL_HEALTH_NAV_SUBMENU } from '../lib/mental-health-pages';
import { useFeatureFlags } from '../hooks/useFeatureFlags';
import { useTestimonialsPublic } from '../hooks/useTestimonialsPublic';

const MENU_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Info', href: '/info' },
  {
    label: 'Mental health',
    href: '/mental-health',
    submenu: MENTAL_HEALTH_NAV_SUBMENU,
  },
  { label: 'Testimonials', href: '/testimonials', requiresTestimonials: true },
  { label: 'FAQ', href: '/faq' },
  { label: 'Contact', href: '/contact' },
  { label: 'About Us', href: '/about' },
  { label: 'Blog', href: '/blog', feature: 'blog' },
];

const navItemSx = {
  color: '#ffffff',
  fontWeight: '600',
  cursor: 'pointer',
  '&:hover': { textDecoration: 'underline' },
};

export default function PublicTopMenu({ currentPath = '' }) {
  const [open, setOpen] = useState(false);
  const [topicMenuAnchor, setTopicMenuAnchor] = useState(null);
  const { user } = useUser();
  const { flags } = useFeatureFlags();
  const { enabled: testimonialsEnabled } = useTestimonialsPublic();

  const menuItems = useMemo(
    () =>
      MENU_ITEMS.filter((item) => {
        if (item.feature && flags[item.feature] === false) return false;
        if (item.requiresTestimonials && !testimonialsEnabled) return false;
        return true;
      }),
    [flags, testimonialsEnabled]
  );

  const currentLabel = useMemo(
    () => menuItems.find((i) => i.href === currentPath)?.label || 'Menu',
    [currentPath, menuItems]
  );

  const goTo = (href) => {
    window.location.href = href;
  };

  return (
    <>
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 48,
          backgroundColor: '#5B9BB5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          zIndex: 1001,
          borderBottom: '1px solid rgba(0,0,0,0.1)',
        }}
      >
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            alignItems: 'center',
            gap: 4,
          }}
        >
          {menuItems.map((item) =>
            item.submenu ? (
              <Box
                key={item.href}
                sx={{ display: 'flex', alignItems: 'center', gap: 0 }}
              >
                <Typography
                  component="span"
                  variant="body2"
                  sx={{
                    ...navItemSx,
                    textDecoration: currentPath === item.href ? 'underline' : 'none',
                  }}
                  onClick={() => goTo(item.href)}
                >
                  {item.label}
                </Typography>
                <IconButton
                  size="small"
                  aria-label={`${item.label} topics`}
                  aria-haspopup="true"
                  aria-expanded={Boolean(topicMenuAnchor)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTopicMenuAnchor(topicMenuAnchor ? null : e.currentTarget);
                  }}
                  sx={{
                    color: '#ffffff',
                    p: 0,
                    ml: -0.25,
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.15)' },
                  }}
                >
                  <ArrowDropDownIcon sx={{ fontSize: 22 }} />
                </IconButton>
                <Menu
                  anchorEl={topicMenuAnchor}
                  open={Boolean(topicMenuAnchor)}
                  onClose={() => setTopicMenuAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                  PaperProps={{
                    sx: {
                      mt: 0.5,
                      backgroundColor: '#F0F7FA',
                      border: '1px solid #5B9BB5',
                      minWidth: 220,
                    },
                  }}
                >
                  {item.submenu.map((sub) => (
                    <MenuItem
                      key={sub.href}
                      onClick={() => {
                        setTopicMenuAnchor(null);
                        goTo(sub.href);
                      }}
                      sx={{ color: '#000', fontWeight: 600, fontSize: '0.875rem' }}
                    >
                      {sub.label}
                    </MenuItem>
                  ))}
                </Menu>
              </Box>
            ) : (
              <Typography
                key={item.href}
                variant="body2"
                sx={{
                  ...navItemSx,
                  textDecoration: currentPath === item.href ? 'underline' : 'none',
                }}
                onClick={() => goTo(item.href)}
              >
                {item.label}
              </Typography>
            )
          )}
        </Box>

        <Box
          sx={{
            display: { xs: user ? 'none' : 'flex', md: 'none' },
            width: '100%',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <IconButton onClick={() => setOpen(true)} size="small" aria-label="Open menu">
            <MenuIcon sx={{ color: '#ffffff' }} />
          </IconButton>
          <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700 }}>
            {currentLabel}
          </Typography>
          <Box sx={{ width: 32 }} />
        </Box>
      </Box>

      <Drawer anchor="left" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 280 }} role="presentation" onClick={() => setOpen(false)}>
          <List>
            {menuItems.map((item) =>
              item.submenu ? (
                <Box key={item.href}>
                  <ListItemButton
                    selected={currentPath === item.href}
                    onClick={() => goTo(item.href)}
                  >
                    <ListItemText primary={item.label} secondary="Topic overview" />
                  </ListItemButton>
                  {item.submenu.map((sub) => (
                    <ListItemButton
                      key={sub.href}
                      sx={{ pl: 4, py: 0.75 }}
                      onClick={() => goTo(sub.href)}
                    >
                      <ListItemText
                        primary={sub.label}
                        primaryTypographyProps={{ variant: 'body2', sx: { fontWeight: 600 } }}
                      />
                    </ListItemButton>
                  ))}
                </Box>
              ) : (
                <ListItemButton
                  key={item.href}
                  selected={currentPath === item.href}
                  onClick={() => goTo(item.href)}
                >
                  <ListItemText primary={item.label} />
                </ListItemButton>
              )
            )}
          </List>
        </Box>
      </Drawer>
    </>
  );
}
