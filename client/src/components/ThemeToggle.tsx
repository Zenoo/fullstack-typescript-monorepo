import { DarkMode, LightMode } from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useColorMode } from '../theme/ColorModeContext';

export default function ThemeToggle() {
  const { mode, toggle } = useColorMode();
  const { t } = useTranslation();
  const label = t(mode === 'light' ? 'switchToDarkMode' : 'switchToLightMode');

  return (
    <Tooltip title={label}>
      <IconButton color="inherit" aria-label={label} onClick={toggle}>
        {mode === 'light' ? <DarkMode /> : <LightMode />}
      </IconButton>
    </Tooltip>
  );
}
