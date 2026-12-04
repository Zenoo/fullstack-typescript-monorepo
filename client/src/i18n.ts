import {
  LANGUAGES, DEFAULT_LANGUAGE, type Language,
} from '@fullstack-typescript-monorepo/core';
import i18n, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { withPluralFallbacks } from './i18n/withPluralFallbacks';

const modules = import.meta.glob<ResourceKey>('./i18n/locales/*/*.json', { import: 'default' });

export function getInitialLanguage(): Language {
  const savedLanguage = localStorage.getItem('language');

  return LANGUAGES.find(language => language === savedLanguage) ?? DEFAULT_LANGUAGE;
}

const backend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read(language, namespace, callback) {
    const load = modules[`./i18n/locales/${language}/${namespace}.json`];

    if (!load) {
      callback(new Error(`Missing translation namespace ${language}/${namespace}`), false);

      return;
    }

    load().then(
      messages => callback(null, withPluralFallbacks(messages, language)),
      error => callback(error, false),
    );
  },
};

void i18n.use(backend).use(initReactI18next).init({
  lng: getInitialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...LANGUAGES],
  load: 'currentOnly',
  ns: ['common'],
  defaultNS: 'common',
  keySeparator: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: true },
  returnObjects: true,
}).catch(error => {
  console.error('Error loading language', error);
});
