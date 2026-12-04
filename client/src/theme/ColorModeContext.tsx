import {
  createContext, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { useMatch } from 'react-router';

type Mode = 'light' | 'dark';

const keys = {
  app: 'app-color-mode',
  admin: 'admin-color-mode',
};

const ColorModeContext = createContext({
  mode: 'light' as Mode,
  toggle: () => {},
});

const readMode = (key: string): Mode => localStorage.getItem(key) === 'dark' ? 'dark' : 'light';

export function ColorModeProvider({ children }: {children: ReactNode}) {
  const inAdmin = Boolean(useMatch('/app/admin/*'));
  const [appMode, setAppMode] = useState(() => readMode(keys.app));
  const [adminMode, setAdminMode] = useState(() => readMode(keys.admin));

  useEffect(() => localStorage.setItem(keys.app, appMode), [appMode]);
  useEffect(() => localStorage.setItem(keys.admin, adminMode), [adminMode]);

  const mode = inAdmin ? adminMode : appMode;
  const setMode = inAdmin ? setAdminMode : setAppMode;

  const value = useMemo(() => ({
    mode,
    toggle: () => setMode(previous => previous === 'light' ? 'dark' : 'light'),
  }), [mode, setMode]);

  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>;
}

export const useColorMode = () => useContext(ColorModeContext);
