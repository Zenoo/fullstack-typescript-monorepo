import {
  Input, Person, Menu as MenuIcon,
} from '@mui/icons-material';
import {
  AppBar,
  AppBarProps,
  Box,
  IconButton,
  Toolbar,
  Tooltip,
} from '@mui/material';
import React, { useCallback } from 'react';
import { Link as RouterLink } from 'react-router';
import Logo from '../../components/Logo';
import ThemeToggle from '../../components/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';

interface Props extends AppBarProps {
  onMobileNavOpen: () => void;
}

function TopBar({ onMobileNavOpen, ...rest }: Props) {
  const auth = useAuth();

  /**
   * Sign out
   */
  const handleSignout = useCallback(() => {
    auth.signout();
  }, [auth]);

  return (
    <AppBar elevation={0} {...rest}>
      <Toolbar>
        <RouterLink to="/app/home">
          <Logo sx={{ height: 50 }} />
        </RouterLink>
        <Box sx={{ flexGrow: 1 }} />
        <ThemeToggle />
        <Box sx={{
          display: {
            xs: 'none',
            lg: 'flex',
          },
        }}>
          <RouterLink to="/app/account">
            <IconButton size="large">
              <Tooltip title="Account">
                <Person />
              </Tooltip>
            </IconButton>
          </RouterLink>
          <IconButton color="inherit" onClick={handleSignout} size="large">
            <Tooltip title="Logout">
              <Input />
            </Tooltip>
          </IconButton>
        </Box>
        <IconButton
          color="inherit"
          onClick={onMobileNavOpen}
          size="large"
          sx={{
            display: {
              xs: 'inline-flex',
              lg: 'none',
            },
          }}
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}

export default TopBar;
