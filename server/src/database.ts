import { PrismaClient, type Prisma } from '@fullstack-typescript-monorepo/prisma';

const options = {
  omit: {
    user: {
      password: true,
      connexionToken: true,
      passwordResetHash: true,
      passwordResetExpiresAt: true,
    },
  },
} satisfies Prisma.PrismaClientOptions;

export type Database = PrismaClient<typeof options>;

export function createPrisma(): Database {
  return new PrismaClient(options);
}
