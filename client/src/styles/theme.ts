import { extendTheme } from '@mui/joy/styles';

declare module '@mui/joy/styles' {
  interface Palette {
    secondary: {
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    };
    orange: {
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    };
  }
}

export const theme = extendTheme({
  colorSchemes: {
    light: {
      palette: {
        // Primary (Falcon AI Blue) - базируется на #1976d2
        primary: {
          50: '#e3f2fd',
          100: '#bbdefb',
          200: '#90caf9',
          300: '#64b5f6',
          400: '#42a5f5',
          500: '#1976d2', // Main brand color
          600: '#1565c0',
          700: '#0f5091', // Monotonic: darker than 600, lighter than 800
          800: '#0d47a1',
          900: '#073270',
        },
        // Secondary (Purple from Berry)
        secondary: {
          50: '#ede7f6',
          100: '#d1c4e9',
          200: '#b39ddb',
          300: '#9575cd',
          400: '#7e57c2',
          500: '#673ab7',
          600: '#5e35b1',
          700: '#512da8',
          800: '#4527a0',
          900: '#311b92',
        },
        // Orange/Accent (Falcon AI Accent) - базируется на #ff6b35
        orange: {
          50: '#fff3e0',
          100: '#ffe0b2',
          200: '#ffcc80',
          300: '#ffb74d',
          400: '#ffa726',
          500: '#ff6b35', // Main accent color
          600: '#f57c00',
          700: '#e65100',
          800: '#d84315',
          900: '#bf360c',
        },
        // Success (Green from Berry - monotonic progression)
        success: {
          50: '#e8f5e9',
          100: '#c8e6c9',
          200: '#a5d6a7',
          300: '#81c784',
          400: '#66bb6a',
          500: '#4caf50',
          600: '#43a047',
          700: '#388e3c',
          800: '#2e7d32',
          900: '#1b5e20',
        },
        // Warning (Yellow from Berry)
        warning: {
          50: '#fff8e1',
          100: '#ffecb3',
          200: '#ffe57f',
          300: '#ffd54f',
          400: '#ffca28',
          500: '#ffc107',
          600: '#ffb300',
          700: '#ffa000',
          800: '#ff8f00',
          900: '#ff6f00',
        },
        // Danger/Error (Red from Berry)
        danger: {
          50: '#ffebee',
          100: '#ffcdd2',
          200: '#ef9a9a',
          300: '#e57373',
          400: '#ef5350',
          500: '#f44336',
          600: '#e53935',
          700: '#d32f2f',
          800: '#c62828',
          900: '#b71c1c',
        },
        // Neutral/Grey (from Berry with slight adjustments)
        neutral: {
          50: '#f8fafc',
          100: '#eef2f6',
          200: '#e3e8ef',
          300: '#cdd5df',
          400: '#9aa5b1',
          500: '#697586',
          600: '#4b5565',
          700: '#364152',
          800: '#1f2937',
          900: '#121926',
        },
        // Text colors
        text: {
          primary: '#364152',
          secondary: '#697586',
          tertiary: '#9aa5b1',
        },
        // Background
        background: {
          body: '#f8fafc',
          surface: '#ffffff',
          level1: '#eef2f6',
          level2: '#e3e8ef',
        },
        // Divider
        divider: '#e3e8ef',
      },
    },
    dark: {
      palette: {
        // Primary (Falcon AI Blue - consistent across modes)
        primary: {
          50: '#e3f2fd',
          100: '#bbdefb',
          200: '#90caf9',
          300: '#64b5f6',
          400: '#42a5f5',
          500: '#1976d2', // Main brand color - consistent with light mode
          600: '#1565c0',
          700: '#0f5091', // Monotonic: darker than 600, lighter than 800
          800: '#0d47a1',
          900: '#073270',
        },
        // Secondary (Dark variant from Berry)
        secondary: {
          50: '#ede7f6',
          100: '#d1c4e9',
          200: '#b39ddb',
          300: '#9575cd',
          400: '#7e57c2',
          500: '#7c4dff',
          600: '#651fff',
          700: '#6200ea',
          800: '#4a1e9a', // Monotonic: darker than 700, lighter than 900
          900: '#311b92',
        },
        // Orange (same as light)
        orange: {
          50: '#fff3e0',
          100: '#ffe0b2',
          200: '#ffcc80',
          300: '#ffb74d',
          400: '#ffa726',
          500: '#ff6b35',
          600: '#f57c00',
          700: '#e65100',
          800: '#d84315',
          900: '#bf360c',
        },
        // Success (monotonic progression - same as light for consistency)
        success: {
          50: '#e8f5e9',
          100: '#c8e6c9',
          200: '#a5d6a7',
          300: '#81c784',
          400: '#66bb6a',
          500: '#4caf50',
          600: '#43a047',
          700: '#388e3c',
          800: '#2e7d32',
          900: '#1b5e20',
        },
        // Warning
        warning: {
          50: '#fff8e1',
          100: '#ffecb3',
          200: '#ffe57f',
          300: '#ffd54f',
          400: '#ffca28',
          500: '#ffc107',
          600: '#ffb300',
          700: '#ffa000',
          800: '#ff8f00',
          900: '#ff6f00',
        },
        // Danger
        danger: {
          50: '#ffebee',
          100: '#ffcdd2',
          200: '#ef9a9a',
          300: '#e57373',
          400: '#ef5350',
          500: '#f44336',
          600: '#e53935',
          700: '#d32f2f',
          800: '#c62828',
          900: '#b71c1c',
        },
        // Neutral/Grey for dark mode
        neutral: {
          50: '#f8fafc',
          100: '#eef2f6',
          200: '#e3e8ef',
          300: '#cdd5df',
          400: '#9aa5b1',
          500: '#697586',
          600: '#4b5565',
          700: '#364152',
          800: '#1f2937',
          900: '#121926',
        },
        // Text colors for dark mode
        text: {
          primary: '#d7dcec',
          secondary: '#bdc8f0',
          tertiary: '#8492c4',
        },
        // Background for dark mode (from Berry)
        background: {
          body: '#1a223f',
          surface: '#111936',
          level1: '#29314f',
          level2: '#212946',
        },
        // Divider
        divider: '#29314f',
      },
    },
  },
  fontFamily: {
    body: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    display: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  typography: {
    // Заголовки (Berry inspired)
    h1: {
      fontSize: '2.125rem', // 34px
      fontWeight: 700,
      lineHeight: 1.2,
    },
    h2: {
      fontSize: '1.5rem', // 24px
      fontWeight: 700,
      lineHeight: 1.3,
    },
    h3: {
      fontSize: '1.25rem', // 20px
      fontWeight: 600,
      lineHeight: 1.4,
    },
    h4: {
      fontSize: '1rem', // 16px
      fontWeight: 600,
      lineHeight: 1.5,
    },
    'title-lg': {
      fontSize: '1.125rem', // 18px
      fontWeight: 600,
      lineHeight: 1.5,
    },
    'title-md': {
      fontSize: '0.875rem', // 14px
      fontWeight: 500,
      lineHeight: 1.5,
    },
    'title-sm': {
      fontSize: '0.75rem', // 12px
      fontWeight: 500,
      lineHeight: 1.5,
    },
    'body-lg': {
      fontSize: '1rem', // 16px
      fontWeight: 400,
      lineHeight: 1.5,
    },
    'body-md': {
      fontSize: '0.875rem', // 14px
      fontWeight: 400,
      lineHeight: 1.5,
    },
    'body-sm': {
      fontSize: '0.75rem', // 12px
      fontWeight: 400,
      lineHeight: 1.5,
    },
  },
  spacing: (factor: number) => `${0.25 * factor}rem`,
  radius: {
    xs: '0.25rem', // 4px (Berry button radius)
    sm: '0.375rem', // 6px
    md: '0.5rem', // 8px (Berry default)
    lg: '0.75rem', // 12px
    xl: '1rem', // 16px
  },
  breakpoints: {
    values: {
      xs: 0,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
    },
  },
  shadow: {
    xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    sm: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
    md: '0 2px 14px 0 rgba(32, 40, 45, 0.08)', // Berry default shadow
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },
});
