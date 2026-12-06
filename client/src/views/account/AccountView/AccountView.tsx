import { Container, Grid } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import Page from '../../../components/Page';
import Profile from './Profile';
import ProfileDetails from './ProfileDetails';

function Account() {
  const { t } = useTranslation();

  return (
    <Page title={t('account')}>
      <Container maxWidth="lg">
        <Grid container spacing={3}>
          <Grid size={{
            xs: 12,
            md: 6,
            lg: 4,
          }}>
            <Profile />
          </Grid>
          <Grid size={{
            xs: 12,
            md: 6,
            lg: 8,
          }}>
            <ProfileDetails />
          </Grid>
        </Grid>
      </Container>
    </Page>
  );
}

export default Account;
