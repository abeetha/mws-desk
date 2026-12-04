import { createTheme } from '@mui/material/styles';

export const mwsTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0F2A4A',
      light: '#244A75',
      dark: '#081A30',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#1D6FA5',
      light: '#4C93C3',
      dark: '#124D75',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F4F6F9',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#102033',
      secondary: '#526277',
    },
    divider: '#E2E8F0',
    success: {
      main: '#15803D',
      light: '#DCFCE7',
      dark: '#166534',
    },
    warning: {
      main: '#B45309',
      light: '#FEF3C7',
      dark: '#92400E',
    },
    error: {
      main: '#B91C1C',
      light: '#FEE2E2',
      dark: '#991B1B',
    },
    info: {
      main: '#0369A1',
      light: '#E0F2FE',
      dark: '#075985',
    },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      fontSize: '1.625rem',
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.015em',
      fontSize: '1.25rem',
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      fontSize: '1rem',
    },
    subtitle2: {
      fontWeight: 600,
      fontSize: '0.8125rem',
    },
    body2: {
      fontSize: '0.875rem',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#F4F6F9',
          color: '#102033',
          WebkitFontSmoothing: 'antialiased',
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderColor: '#E2E8F0',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          borderColor: '#E2E8F0',
          boxShadow: '0 1px 2px rgba(15, 42, 74, 0.04)',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingLeft: 16,
          paddingRight: 16,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: '#F8FAFC',
          color: '#475569',
          fontWeight: 600,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          borderBottomColor: '#E2E8F0',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 6,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
        },
      },
    },
  },
});
