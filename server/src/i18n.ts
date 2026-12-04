import { fileURLToPath } from 'node:url';
import { DEFAULT_LANGUAGE, LANGUAGES } from '@fullstack-typescript-monorepo/core';
import type { Request } from 'express';
import i18next from 'i18next';
import Backend from 'i18next-fs-backend';

export function initializeI18n() {
  return i18next.use(Backend).init({
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    preload: [...LANGUAGES],
    supportedLngs: [...LANGUAGES],
    backend: {
      loadPath: fileURLToPath(new URL('../i18n/{{lng}}.json', import.meta.url)),
    },
    returnNull: false,
  });
}

export function requestTranslations(req: Request) {
  return i18next.getFixedT(req.acceptsLanguages(...LANGUAGES) || DEFAULT_LANGUAGE);
}
