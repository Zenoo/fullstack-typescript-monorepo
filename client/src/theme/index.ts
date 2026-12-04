import { createTheme } from '@mui/material';
import { enUS as pickersEnUS } from '@mui/x-date-pickers/locales';
import { enUS as coreEnUS } from '@mui/material/locale';
import { FontStyle } from '@mui/material/styles/createTypography';
import ThemeOptions from './ThemeOptions';

interface TypeTransition {
  time: string;
}

interface TypeScrollbar {
  main: string;
  hover: string;
}

declare module '@mui/material/styles' {
  interface TypeBackground {
    dark: string;
    whiteTransparent: string;
  }

  interface Palette {
    transition: TypeTransition;
    scrollbar: TypeScrollbar;
  }
  interface PaletteOptions {
    transition: TypeTransition;
    scrollbar: TypeScrollbar;
  }
  interface Typography {
    largeTextBackground: FontStyle;
    tinyTextBackground: FontStyle;
  }
}

const theme = createTheme(
  {
    ...ThemeOptions,
    palette: {
      ...ThemeOptions.palette,
      mode: 'light',
    },
  },
  pickersEnUS,
  coreEnUS,
);

export default theme;
