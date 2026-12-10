import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#59E1C5',
      light: '#91F0DC',
      dark: '#2EB89D',
    },
    secondary: {
      main: '#9488FF',
      light: '#B9B2FF',
      dark: '#7062E8',
    },
    background: {
      default: '#080E1B',
      paper: '#111B2D',
    },
    text: {
      primary: '#F3F6FC',
      secondary: '#9BAAC0',
    },
    success: {
      main: '#59D7A5',
    },
    warning: {
      main: '#F2C46D',
    },
    error: {
      main: '#FF7785',
    },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", "Roboto", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.035em',
      lineHeight: 1.15,
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.015em',
    },
    body1: {
      fontSize: '0.96rem',
      lineHeight: 1.65,
    },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#111B2D',
          backgroundImage: 'none',
          border: '1px solid rgba(151, 170, 200, 0.14)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 11,
          textTransform: 'none',
          fontWeight: 600,
          paddingInline: 16,
        },
        contained: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 8px 24px rgba(89, 225, 197, 0.18)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          fontWeight: 600,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 11,
            backgroundColor: 'rgba(255, 255, 255, 0.025)',
            '& fieldset': {
              borderColor: 'rgba(151, 170, 200, 0.2)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(151, 170, 200, 0.42)',
            },
          },
        },
      },
    },
  },
});

export default theme;