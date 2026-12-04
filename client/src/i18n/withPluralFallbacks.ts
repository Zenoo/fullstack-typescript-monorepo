import type { ResourceKey } from 'i18next';

const extraCategoriesByLanguage = new Map<string, Intl.LDMLPluralRule[]>();

export function withPluralFallbacks(resources: ResourceKey, language: string): ResourceKey {
  let categories = extraCategoriesByLanguage.get(language);

  if (!categories) {
    categories = new Intl.PluralRules(language).resolvedOptions().pluralCategories
      .filter(category => category !== 'one' && category !== 'other');
    extraCategoriesByLanguage.set(language, categories);
  }

  if (!categories.length || typeof resources !== 'object' || Array.isArray(resources)) {
    return resources;
  }

  const normalize = (value: unknown): unknown => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value;
    }

    const translations = Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, normalize(entry)]),
    );

    for (const [key, entry] of Object.entries(translations)) {
      if (!key.endsWith('_other') || key.endsWith('_ordinal_other') || typeof entry !== 'string') {
        continue;
      }

      const base = key.slice(0, -'_other'.length);

      // Fill cardinal forms from this locale and preserve explicit and ordinal translations.
      for (const category of categories) {
        const pluralKey = `${base}_${category}`;

        if (!Object.hasOwn(translations, pluralKey)) {
          translations[pluralKey] = entry;
        }
      }
    }

    return translations;
  };

  return normalize(resources) as ResourceKey;
}
