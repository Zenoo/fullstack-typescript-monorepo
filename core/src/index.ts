export type { TableState } from './TableState.js';
export { HttpError } from './utils/HttpError.js';
import ExpectedError from './utils/ExpectedError.js';
import pad from './utils/pad.js';

export { ExpectedError, pad };

export const LANGUAGES = ['en', 'fr'] as const;
export const DEFAULT_LANGUAGE = LANGUAGES[0];
export type Language = (typeof LANGUAGES)[number];

export type PrismaInclude = {
  [key: string]: boolean | PrismaInclude;
};
