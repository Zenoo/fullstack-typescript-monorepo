import { createTheme } from '@mui/material';
import { enUS as pickersEnUS } from '@mui/x-date-pickers/locales';
import { enUS as coreEnUS } from '@mui/material/locale';
import type { TypographyStyle } from '@mui/material/styles';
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
  interface TypographyVariants {
    largeTextBackground: TypographyStyle;
    tinyTextBackground: TypographyStyle;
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
