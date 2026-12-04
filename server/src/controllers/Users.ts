import type { Database } from '../database.js';
import { createHash, randomBytes } from 'node:crypto';
import { HttpError } from '@fullstack-typescript-monorepo/core';
import { Lang, Prisma } from '@fullstack-typescript-monorepo/prisma';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import i18next from 'i18next';
import { requestTranslations } from '../i18n.js';
import Env from '../utils/Env.js';
import MailUtils, { MAIL_SENDER } from '../utils/MailUtils.js';
import TableUtils, { TableRequestBody } from '../utils/TableUtils.js';
import auth, { publicUserSelect, requireAdmin } from '../utils/auth.js';
import sendError from '../utils/sendError.js';
import { createSessionToken, isSessionTokenActive } from '../utils/UserUtils.js';
import REST from './REST.js';

const hashResetCode = (code: string) => createHash('sha256').update(code).digest('hex');
const resetLifetime = 30 * 60 * 1000;

function validPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;
}

function readPerson(value: unknown): Prisma.PersonCreateWithoutUserInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Invalid profile');
  }

  const {
    firstName, lastName, email, phone,
  } = value as Record<string, unknown>;

  if (typeof firstName !== 'string' || typeof lastName !== 'string' || typeof email !== 'string'
    || (phone !== undefined && phone !== null && typeof phone !== 'string')) {
    throw new HttpError(400, 'Invalid profile');
  }

  return {
    firstName,
    lastName,
    email,
    phone,
  };
}

const authenticate = (prisma: Database) => async (req: Request, res: Response) => {
  const t = requestTranslations(req);

  try {
    const { login, password } = req.body;

    if (typeof login !== 'string' || !login) {
      throw new HttpError(400, t('missingLogin'));
    }

    if (typeof password !== 'string' || !password) {
      throw new HttpError(400, t('missingPassword'));
    }

    const user = await prisma.user.findFirst({
      where: {
        login,
        active: true,
      },
      select: {
        ...publicUserSelect,
        password: true,
        connexionToken: true,
      },
    });

    if (user) {
      const {
        password: passwordHash, connexionToken, ...profile
      } = user;

      if (password === connexionToken && isSessionTokenActive(connexionToken)) {
        res.json({
          ...profile,
          connexionToken,
        });

        return;
      }

      if (passwordHash && validPassword(password) && await bcrypt.compare(password, passwordHash)) {
        // Compare and set so simultaneous logins converge on the same valid token.
        if (isSessionTokenActive(connexionToken)) {
          res.json({
            ...profile,
            connexionToken,
          });

          return;
        }

        const token = createSessionToken();

        const result = await prisma.user.updateMany({
          where: {
            id: user.id,
            active: true,
            password: passwordHash,
            connexionToken,
          },
          data: { connexionToken: token },
        });

        if (result.count) {
          res.json({
            ...profile,
            connexionToken: token,
          });

          return;
        }

        const current = await prisma.user.findFirst({
          where: {
            id: user.id,
            active: true,
            password: passwordHash,
          },
          select: {
            ...publicUserSelect,
            connexionToken: true,
          },
        });

        if (current && isSessionTokenActive(current.connexionToken)) {
          res.json(current);

          return;
        }
      }
    }

    throw new HttpError(401, t('invalidPassword'));
  } catch (error) {
    sendError(res, error);
  }
};

const changePassword = (prisma: Database) =>
  async (req: Request<{id: string}>, res: Response) => {
    const t = requestTranslations(req);

    try {
      const id = Number(req.params.id);
      const user = await auth(prisma, req);
      const { password } = req.body;

      if (user.id !== id && !user.admin) {
        throw new HttpError(403, t('unauthorized'));
      }

      if (!validPassword(password)) {
        throw new HttpError(400, t('missingPassword'));
      }

      const connexionToken = user.id === id ? createSessionToken() : '';

      await prisma.user.update({
        where: { id },
        data: {
          password: await bcrypt.hash(password, 10),
          connexionToken,
          passwordResetHash: null,
          passwordResetExpiresAt: null,
        },
      });

      res.json({
        message: t('passwordUpdated'),
        connexionToken,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

const sendPasswordResetEmail = (prisma: Database) =>
  async (req: Request, res: Response) => {
    const t = requestTranslations(req);

    try {
      const { login } = req.body;

      if (typeof login !== 'string' || !login) {
        throw new HttpError(400, t('missingLogin'));
      }

      const user = await prisma.user.findFirst({
        where: {
          login,
          active: true,
        },
        select: publicUserSelect,
      });

      if (user) {
        const code = randomBytes(32).toString('hex');
        const passwordResetHash = hashResetCode(code);
        const url = new URL('/login', Env.SELF_URL);

        url.searchParams.set('login', user.login);
        url.searchParams.set('reset', code);
        const emailT = i18next.getFixedT(user.lang);

        await prisma.user.update({
          where: { id: user.id },
          data: {
            passwordResetHash,
            passwordResetExpiresAt: new Date(Date.now() + resetLifetime),
          },
        });

        try {
          const mailInfo = await MailUtils.sendMail({
            from: MAIL_SENDER,
            to: user.person.email,
            subject: emailT('resetYourPassword'),
            text: `${emailT('clickLinkToResetPassword')}: ${url.href}`,
            html: MailUtils.passwordResetTemplate(url.href, emailT),
          });

          if (!mailInfo.accepted.length) {
            throw new Error('Password reset email was rejected');
          }
        } catch (error) {
          console.error(error);
          await prisma.user.updateMany({
            where: {
              id: user.id,
              passwordResetHash,
            },
            data: {
              passwordResetHash: null,
              passwordResetExpiresAt: null,
            },
          });
        }
      }

      res.json({ message: t('emailSent') });
    } catch (error) {
      sendError(res, error);
    }
  };

function resetWhere(login: unknown, code: unknown, req: Request): Prisma.UserWhereInput {
  if (typeof login !== 'string' || typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code)) {
    throw new HttpError(400, requestTranslations(req)('invalidToken'));
  }

  return {
    login,
    active: true,
    passwordResetHash: hashResetCode(code),
    passwordResetExpiresAt: { gt: new Date() },
  };
}

const checkResetCodeValidity = (prisma: Database) =>
  async (req: Request, res: Response) => {
    try {
      const { login, code } = req.body;

      const match = await prisma.user.findFirst({
        where: resetWhere(login, code, req),
        select: { id: true },
      });

      res.json(Boolean(match));
    } catch (error) {
      sendError(res, error);
    }
  };

const resetPassword = (prisma: Database) => async (req: Request, res: Response) => {
  const t = requestTranslations(req);

  try {
    const {
      code, login, password,
    } = req.body;

    if (!validPassword(password)) {
      throw new HttpError(400, t('missingPassword'));
    }

    const where = resetWhere(login, code, req);
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await prisma.user.updateMany({
      where: {
        ...where,
        passwordResetExpiresAt: { gt: new Date() },
      },
      data: {
        password: hashedPassword,
        connexionToken: '',
        passwordResetHash: null,
        passwordResetExpiresAt: null,
      },
    });

    if (!result.count) {
      throw new HttpError(400, t('invalidToken'));
    }

    res.json({ message: t('passwordUpdated') });
  } catch (error) {
    sendError(res, error);
  }
};

const insert = (prisma: Database) => async (req: Request, res: Response) => {
  try {
    await requireAdmin(prisma, req);

    const {
      login, password, lang, admin, active, person,
    } = req.body;

    if (typeof login !== 'string' || !login || !validPassword(password) || !Object.values(Lang).includes(lang)) {
      throw new HttpError(400, 'Invalid account data');
    }

    const account = await prisma.user.create({
      data: {
        login,
        lang,
        admin: admin === true,
        active: active !== false,
        person: { create: readPerson(person?.create) },
        password: await bcrypt.hash(password, 10),
      },
      select: publicUserSelect,
    });

    res.json(account);
  } catch (error) {
    sendError(res, error);
  }
};

const update = (prisma: Database) => async (req: Request<{id: string}>, res: Response) => {
  try {
    const user = await auth(prisma, req);
    const id = Number(req.params.id);
    const { data } = req.body;

    if (user.id !== id && !user.admin) {
      throw new HttpError(403, requestTranslations(req)('unauthorized'));
    }

    if (!data || !Object.values(Lang).includes(data.lang)) {
      throw new HttpError(400, 'Invalid profile');
    }

    const changes: Prisma.UserUpdateInput = {
      lang: data.lang,
      person: { update: readPerson(data.person?.update) },
    };

    if (user.admin) {
      if (typeof data.login === 'string' && data.login) {
        changes.login = data.login;
      }

      if (typeof data.active === 'boolean') {
        changes.active = data.active;
      }

      if (typeof data.admin === 'boolean') {
        changes.admin = data.admin;
      }
    }

    const account = await prisma.user.update({
      where: { id },
      data: changes,
      select: publicUserSelect,
    });

    res.json(account);
  } catch (error) {
    sendError(res, error);
  }
};

const table = (prisma: Database) =>
  async (req: Request<never, unknown, TableRequestBody>, res: Response) => {
    try {
      await requireAdmin(prisma, req);

      const data = await TableUtils.getData(req, prisma.user, undefined, { person: true }, {
        login: 'text',
        'person.firstName, person.lastName': 'name',
      });

      res.json(data);
    } catch (error) {
      sendError(res, error);
    }
  };

export default {
  ...REST('user'),
  authenticate,
  changePassword,
  sendPasswordResetEmail,
  checkResetCodeValidity,
  resetPassword,
  insert,
  update,
  table,
};
