'use client';

import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { usePathname } from 'next/navigation';
import { createTheme } from '@mui/material/styles';
import { isPublicPath } from '../lib/public-paths';

// Soft blue on white — public / marketing pages
const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5B9BB5',
      light: '#A8C9D8',
      dark: '#3D7A94',
      contrastText: '#ffffff',
    },
    background: {
      default: '#F5FAFC',
      paper: '#ffffff',
    },
    text: {
      primary: '#2C3E50',
      secondary: '#5A6A7A',
    },
  },
});

// Authenticated app chrome — soft blue accents on light surfaces
const darkTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5B9BB5',
      light: '#A8C9D8',
      dark: '#3D7A94',
      contrastText: '#ffffff',
    },
    background: {
      default: '#F5FAFC',
      paper: '#ffffff',
    },
    text: {
      primary: '#2C3E50',
      secondary: '#5A6A7A',
    },
  },
});

export default function ThemeProvider({ children }) {
  const pathname = usePathname() || '';

  // Pathname-first avoids a light→dark flash while Auth0 hydrates on app/doctor pages (CLS).
  // Marketing URLs always use light theme, including when a session exists before redirect.
  const currentTheme = isPublicPath(pathname) ? lightTheme : darkTheme;
  
  return (
    <MuiThemeProvider theme={currentTheme}>
      <CssBaseline />
      {children}
    </MuiThemeProvider>
  );
}
