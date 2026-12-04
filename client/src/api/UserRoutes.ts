import {
  Person,
  Prisma,
  User as _User,
} from '@fullstack-typescript-monorepo/prisma';
import { TableState } from '../components/Datatable';
import Fetch from '../utils/fetcher';
import Super from './Super';

export type User = Omit<_User, 'password' | 'connexionToken' | 'passwordResetHash' | 'passwordResetExpiresAt'>;

export type UserWithPerson = User & {
  person: Person;
};

const UserRoutes = {
  ...Super<
    User,
    Prisma.UserInclude,
    Prisma.UserWhereInput,
    Prisma.UserUpdateInput
  >('user'),
  table: (state: TableState, include?: Prisma.UserInclude) =>
    Fetch<{data: UserWithPerson[]; count: number}>(
      '/api/user/table',
      {
        state,
        include,
      },
      'POST',
    ),
  authenticate: (login: string, password: string) =>
    Fetch<UserWithPerson & {connexionToken: string}>(
      '/api/user/authenticate',
      {
        login,
        password,
      },
      'POST',
    ),
  changePassword: (id: number, password: string) =>
    Fetch<{connexionToken: string}>(`/api/user/${id}/change-password`, { password }, 'POST').then(response => {
      if (response.connexionToken) {
        localStorage.setItem('token', response.connexionToken);
      }
    }),
  sendPasswordResetMail: (login: string) =>
    Fetch('/api/user/send-password-reset-mail', { login }, 'POST'),
  checkResetCodeValidity: (login: string, code: string) =>
    Fetch<boolean>('/api/user/reset-code-check', {
      login,
      code,
    }, 'POST'),
  resetPassword: (login: string, code: string, password: string) =>
    Fetch('/api/user/reset-password', {
      login,
      code,
      password,
    }, 'POST'),
};

export default UserRoutes;
