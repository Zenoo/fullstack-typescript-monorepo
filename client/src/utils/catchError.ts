import type { AlertContextInterface } from '../hooks/useAlert';

const catchError = (alert: AlertContextInterface) => (error: unknown) => {
  let message = 'Request failed';

  if (typeof error === 'string') {
    message = error;
  } else if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    message = error.message;
  }

  alert.open('error', message);
};

export default catchError;
