import { AppBar, Toolbar } from '@mui/material';
import React from 'react';
import { Link as RouterLink } from 'react-router';
import Logo from '../../components/Logo';
import ThemeToggle from '../../components/ThemeToggle';

function TopBar({ ...rest }) {
  return (
    <AppBar elevation={0} {...rest}>
      <Toolbar sx={{ height: 64 }}>
        <RouterLink to="/app/home">
          <Logo sx={{ height: 50 }} />
        </RouterLink>
        <ThemeToggle />
      </Toolbar>
    </AppBar>
  );
}

export default TopBar;
