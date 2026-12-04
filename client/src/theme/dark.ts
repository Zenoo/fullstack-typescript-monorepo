import { createTheme } from '@mui/material';
import { enUS as pickersEnUS } from '@mui/x-date-pickers/locales';
import { enUS as coreEnUS } from '@mui/material/locale';
import ThemeOptions from './ThemeOptions';

const dark = createTheme(
  {
    ...ThemeOptions,
    palette: {
      ...ThemeOptions.palette,
      mode: 'dark',
      background: {
        dark: '#101318',
        default: '#101318',
        paper: '#191e26',
        whiteTransparent: 'rgba(255,255,255,0.12)',
      },
      text: {
        primary: '#f0f3f8',
        secondary: '#bac4d1',
      },
      primary: { main: '#aab6ff' },
      scrollbar: {
        main: 'rgba(255,255,255,.25)',
        hover: 'rgba(255,255,255,.45)',
      },
    },
  },
  pickersEnUS,
  coreEnUS,
);

export default dark;
