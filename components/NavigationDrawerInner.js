'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useAppSelector } from '../store/hooks';
import { canAccessPage } from '../hooks/useAccessControl';
import { useFeatureFlags } from '../hooks/useFeatureFlags';
import { PATH_FEATURE_FLAGS } from '../lib/feature-flags-shared';
import { hasAnyRole, rolesFromAuth0User } from '../lib/roles';
import {
  useNavigationDrawer,
  DRAWER_WIDTH_EXPANDED,
  DRAWER_WIDTH_COLLAPSED,
} from './NavigationDrawerContext';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Box,
  Typography,
  Tooltip,
} from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  Dashboard,
  Person,
  MedicalServices,
  Scale,
  Restaurant,
  Medication,
  AdminPanelSettings,
  Description,
  Schedule,
  Report,
  Groups,
  Article,
  Settings,
  EventAvailable,
  Science,
  CreditCard,
  ReceiptLong,
  CalendarMonth,
} from '@mui/icons-material';

export default function NavigationDrawerInner() {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useUser();
  const { expanded, toggleExpanded } = useNavigationDrawer();

  const profileState = useAppSelector((state) => state.profile);
  const { isEnabled } = useFeatureFlags();
  const sessionRoles = user?.roles || user?.groups || rolesFromAuth0User(user) || [];
  const isDoctor = hasAnyRole(sessionRoles, ['Doctor']);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navigationItems = [
    ...(canAccessPage(user, 'basic', profileState.profile)
      ? [
          { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
          { text: 'Profile', icon: <Person />, path: '/profile' },
          { text: 'Appointments', icon: <Schedule />, path: '/appointments' },
          { text: 'Lab Results', icon: <Science />, path: '/lab-results' },
          { text: 'Pay', icon: <CreditCard />, path: '/checkout' },
          { text: 'Consent Forms', icon: <Description />, path: '/consent-forms' },
        ]
      : []),
    ...(canAccessPage(user, 'consultation', profileState.profile)
      ? [
          { text: 'Membership Area', icon: <Groups />, path: '/membership' },
          { text: 'Side Effects', icon: <MedicalServices />, path: '/side-effects' },
          { text: 'Weight Logging', icon: <Scale />, path: '/weight-logging' },
          { text: 'Medication Tracker', icon: <Medication />, path: '/medication-tracker' },
          { text: 'Meal Tracker', icon: <Restaurant />, path: '/meal-tracker' },
        ]
      : []),
    ...(isDoctor
      ? [
          { text: 'My Calendar', icon: <CalendarMonth />, path: '/doctor/calendar' },
          { text: 'My Public Profile', icon: <Person />, path: '/doctor/profile' },
        ]
      : []),
    ...(canAccessPage(user, 'admin', profileState.profile)
      ? [
          { text: 'User Management', icon: <AdminPanelSettings />, path: '/admin' },
          { text: 'Invoices', icon: <ReceiptLong />, path: '/admin/invoices' },
          { text: 'All Appointments', icon: <EventAvailable />, path: '/admin/appointments' },
          { text: 'Consent Templates', icon: <Description />, path: '/admin/consent-templates' },
          { text: 'Manage Blog', icon: <Article />, path: '/admin/blog' },
          { text: 'Reschedule Requests', icon: <Schedule />, path: '/admin/reschedule-requests' },
          { text: 'Side Effects Reports', icon: <Report />, path: '/admin/side-effects' },
          { text: 'System Settings', icon: <Settings />, path: '/admin/settings' },
        ]
      : []),
  ].filter((item) => {
    const flagKey = PATH_FEATURE_FLAGS[item.path];
    return !flagKey || isEnabled(flagKey);
  });

  const handleNavigation = (path) => {
    router.push(path);
  };

  if (!mounted || isLoading) {
    return null;
  }

  const drawerWidth = expanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED;

  return (
    <Drawer
      variant="permanent"
      open
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        alignSelf: 'stretch',
        height: '100vh',
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
        transition: (theme) =>
          theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          position: 'relative',
          height: '100%',
          overflowX: 'hidden',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRight: '1px solid rgba(91, 155, 181, 0.25)',
          transition: (theme) =>
            theme.transitions.create('width', {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
        },
      }}
    >
      <Box
        sx={{
          px: expanded ? 2 : 1,
          py: 1.5,
          backgroundColor: '#F5FAFC',
          color: '#5B9BB5',
          minHeight: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: expanded ? 'space-between' : 'center',
          borderBottom: '1px solid rgba(91, 155, 181, 0.2)',
        }}
      >
        {expanded && (
          <Typography
            variant="h6"
            component="div"
            className="Serenity_logo"
            sx={{ fontSize: '1.6rem !important', lineHeight: 1 }}
          >
            Serenitì
          </Typography>
        )}
        <Tooltip title={expanded ? 'Collapse menu' : 'Expand menu'} placement="right">
          <IconButton
            color="inherit"
            aria-label={expanded ? 'collapse drawer' : 'expand drawer'}
            onClick={toggleExpanded}
            size="small"
            sx={{ color: '#5B9BB5' }}
          >
            {expanded ? <ChevronLeft /> : <ChevronRight />}
          </IconButton>
        </Tooltip>
      </Box>

      <Divider />

      <List sx={{ pt: 1, px: expanded ? 0 : 0.5 }}>
        {navigationItems.map((item) => {
          const selected = pathname === item.path;
          const button = (
            <ListItemButton
              onClick={() => handleNavigation(item.path)}
              selected={selected}
              sx={{
                minHeight: 48,
                justifyContent: expanded ? 'initial' : 'center',
                px: expanded ? 2 : 1.25,
                mx: expanded ? 1 : 0.5,
                borderRadius: 1,
                '&.Mui-selected': {
                  backgroundColor: 'rgba(91, 155, 181, 0.2)',
                  color: '#5B9BB5',
                  '&:hover': {
                    backgroundColor: 'rgba(91, 155, 181, 0.3)',
                  },
                  '& .MuiListItemIcon-root': {
                    color: '#5B9BB5',
                  },
                },
                '&:hover': {
                  backgroundColor: 'rgba(91, 155, 181, 0.1)',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  mr: expanded ? 2 : 0,
                  justifyContent: 'center',
                  color: '#5B9BB5',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                sx={{
                  opacity: expanded ? 1 : 0,
                  display: expanded ? 'block' : 'none',
                }}
                primaryTypographyProps={{
                  fontWeight: selected ? 'bold' : 'normal',
                  color: '#5B9BB5',
                  noWrap: true,
                }}
              />
            </ListItemButton>
          );

          return (
            <ListItem key={item.text} disablePadding sx={{ display: 'block' }}>
              {expanded ? (
                button
              ) : (
                <Tooltip title={item.text} placement="right" enterDelay={200}>
                  <Box component="span" sx={{ display: 'block' }}>
                    {button}
                  </Box>
                </Tooltip>
              )}
            </ListItem>
          );
        })}
      </List>
    </Drawer>
  );
}
