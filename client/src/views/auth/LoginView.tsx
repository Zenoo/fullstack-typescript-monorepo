import {
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  type DialogProps,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import UserRoutes from '../../api/UserRoutes';
import Logo from '../../components/Logo';
import Page from '../../components/Page';
import Text from '../../components/Text';
import { useAlert } from '../../hooks/useAlert';
import { useAuth } from '../../hooks/useAuth';
import useForm from '../../hooks/useForm';
import catchError from '../../utils/catchError';

interface FormData {
  login: string;
  password: string;
}
interface ResetFormData {
  password: string;
  passwordConfirm: string;
}

function LoginView() {
  const navigate = useNavigate();
  const auth = useAuth();
  const Alert = useAlert();
  const { t } = useTranslation('login');

  const [loading, setLoading] = useState(() => (
    !auth.authed && !!localStorage.getItem('user') && !new URLSearchParams(location.search).has('reset')
  ));

  const [resetLoading, setResetLoading] = useState(false);

  const {
    register, handleSubmit, control, setValue, setFocus,
  } =
    useForm<FormData>('user');

  const login = useWatch({
    name: 'login',
    control,
  });

  /**
   * Login handler
   */
  const onSubmit = (formData: FormData) => {
    setLoading(true);
    auth
      .signin(formData.login, formData.password)
      .then(() => {
        setLoading(false);
        navigate('/app/home', { replace: true });
      })
      .catch((response: string) => {
        catchError(Alert)(response);
        setLoading(false);
      });
  };

  // Restore previous session from localStorage
  useEffect(() => {
    const user = localStorage.getItem('user');
    const token = localStorage.getItem('token') || '';
    const resetLink = new URLSearchParams(location.search).has('reset');

    if (!auth.authed && user && !resetLink) {
      auth
        .signin(user, token)
        .catch((error: unknown) => {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          navigate('/login', { replace: true });
          catchError(Alert)(error);
        })
        .finally(() => {
          setLoading(false);
        });
    }

    if (auth.authed && !resetLink) {
      navigate('/app/home', { replace: true });
    }
  }, [Alert, auth, navigate, t]);

  // Password reset
  const resetPassword = useCallback(() => {
    if (!login) {
      Alert.open('error', t('pleaseEnterLogin'));

      return;
    }

    setLoading(true);
    UserRoutes.sendPasswordResetMail(login)
      .then(() => {
        Alert.open('success', t('passwordResetMailSent'));
      })
      .catch(catchError(Alert))
      .finally(() => {
        setLoading(false);
      });
  }, [Alert, login, t]);

  // Password reset form
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const {
    register: resetRegister,
    handleSubmit: resetHandleSubmit,
    control: resetControl,
    reset: resetForm,
  } = useForm<ResetFormData>('user');

  const password = useWatch({
    name: 'password',
    control: resetControl,
  });

  const closeResetDialog = useCallback(() => {
    setResetDialogOpen(false);
  }, []);

  const onResetDialogClose: DialogProps['onClose'] = (_, reason) => {
    if (reason !== 'backdropClick' && reason !== 'escapeKeyDown') {
      closeResetDialog();
    }
  };

  const checkPasswords = useCallback(
    (value: string) => password === value,
    [password],
  );

  const resetOnSubmit = (formData: ResetFormData) => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get('reset');

    setResetLoading(true);
    UserRoutes.resetPassword(login, code || '', formData.password)
      .then(() => {
        const cleanUrl = new URL(window.location.href);

        cleanUrl.searchParams.delete('reset');
        cleanUrl.searchParams.delete('login');
        window.history.replaceState({}, '', cleanUrl.href);
        auth.signout();
        Alert.open('success', t('passwordResetSuccess'));
      })
      .catch(catchError(Alert))
      .finally(() => {
        setResetLoading(false);
        setResetDialogOpen(false);
        resetForm();
      });
  };

  // Check for password reset code on load
  useEffect(() => {
    const checkCode = async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('reset');
      const log = url.searchParams.get('login');

      if (code) {
        // Prefill login field
        setValue('login', log || '');
        setFocus('login');

        const isValid = await UserRoutes.checkResetCodeValidity(
          log || '',
          code,
        ).catch(catchError(Alert));

        if (!isValid) {
          Alert.open('error', t('invalidResetCode'));
          // Remove code and login from URL
          url.searchParams.delete('reset');
          url.searchParams.delete('login');
          window.history.replaceState({}, '', url.href);

          return;
        }

        // Open reset password dialog
        setResetDialogOpen(true);
      }
    };

    checkCode().catch(catchError(Alert));
  }, [Alert, setFocus, setValue, t]);

  return (
    <Page title={`Fullstack Typescript Monorepo - ${t('login')}`}>
      <Box sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}>
        <Container maxWidth="sm" sx={{ textAlign: 'center' }}>
          <Logo sx={{ maxWidth: 200 }} />
          <form onSubmit={handleSubmit(onSubmit)}>
            <Box sx={{ mb: 3 }}>
              <Text color="textPrimary" h2>
                {t('signIn')}
              </Text>
              <Text body2 color="textSecondary" gutterBottom>
                {t('signInOnFTM')}
              </Text>
            </Box>
            <TextField
              {...register('login', 'text', { required: true })}
              fullWidth
              sx={{ mb: 2 }}
            />
            <TextField
              {...register('password', 'password', { required: true })}
              fullWidth
            />
            <Box sx={{ my: 2 }}>
              <Button
                color="primary"
                loading={loading}
                fullWidth
                size="large"
                type="submit"
                variant="contained"
              >
                {t('signInNow')}
              </Button>
              <Button size="small" sx={{ mt: 2 }} onClick={resetPassword}>
                {t('passwordForgotten')}
              </Button>
            </Box>
          </form>
        </Container>
      </Box>
      <Dialog
        open={resetDialogOpen}
        onClose={onResetDialogClose}
      >
        <form onSubmit={resetHandleSubmit(resetOnSubmit)}>
          <DialogTitle>{t('changePassword')}</DialogTitle>
          <DialogContent>
            <Stack spacing={2}>
              <DialogContentText>
                {t('pleaseEnterNewPassword')}
              </DialogContentText>
              <TextField
                {...resetRegister('password', 'password', { required: true })}
                fullWidth
              />
              <TextField
                {...resetRegister('passwordConfirm', 'password', {
                  required: true,
                  validate: { mustMatch: checkPasswords },
                })}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeResetDialog}>{t('common:cancel')}</Button>
            <Button
              color="primary"
              loading={resetLoading}
              type="submit"
              variant="contained"
            >
              {t('common:save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Page>
  );
}

export default LoginView;
