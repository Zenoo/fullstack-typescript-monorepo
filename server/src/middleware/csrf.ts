import cookieParser from 'cookie-parser';
import { doubleCsrf } from 'csrf-csrf';
import type { Router } from 'express';

const cookieMaxAge = 7 * 24 * 60 * 60 * 1000;

export function installCsrf(api: Router, secret: string, secure: boolean): Error {
  const csrf = doubleCsrf({
    getSecret: () => secret,
    cookieName: secure ? '__Host-csrf' : 'csrf',
    cookieOptions: {
      secure,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: cookieMaxAge,
    },
    getTokenFromRequest: req => req.get('x-csrf-token'),
  });

  api.use(cookieParser());
  api.get('/csrf', (req, res) => {
    // Keep valid tokens shared across tabs. Replace cookies signed with a previous secret.
    const csrfToken = csrf.generateToken(req, res, false, false);

    res.json({ csrfToken });
  });
  api.use(csrf.doubleCsrfProtection);

  return csrf.invalidCsrfTokenError;
}
