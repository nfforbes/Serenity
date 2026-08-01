'use client';

import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5B9BB5',
      light: '#A8C9D8',
      dark: '#3D7A94',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#7BA8BC',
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
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.5rem',
      fontWeight: 600,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          borderColor: '#5B9BB5',
          '&:hover': {
            borderColor: '#3D7A94',
          },
          '&.Mui-disabled': {
            backgroundColor: '#EBF4F8',
            color: '#8AA0B0',
            borderColor: '#D0E4EC',
            '&:hover': {
              backgroundColor: '#3D7A94',
              borderColor: '#D0E4EC',
            },
          },
        },
        contained: {
          backgroundColor: '#5B9BB5',
          color: '#ffffff',
          '&:hover': {
            backgroundColor: '#3D7A94',
          },
        },
        outlined: {
          borderColor: '#5B9BB5',
          color: '#3D7A94',
          '&:hover': {
            borderColor: '#3D7A94',
            backgroundColor: 'rgba(91, 155, 181, 0.08)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 10px rgba(91, 155, 181, 0.12)',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            '& fieldset': {
              borderColor: '#C5D9E3',
            },
            '&:hover fieldset': {
              borderColor: '#5B9BB5',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#5B9BB5',
            },
          },
        },
      },
    },
    MuiFormControl: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            '& fieldset': {
              borderColor: '#C5D9E3',
            },
            '&:hover fieldset': {
              borderColor: '#5B9BB5',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#5B9BB5',
            },
          },
        },
      },
    },
  },
});
