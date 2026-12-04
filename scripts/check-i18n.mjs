import { readFileSync, readdirSync } from 'node:fs';

const read = url => JSON.parse(readFileSync(url, 'utf8'));

function messagesAt(value, prefix = '') {
  return Object.entries(value).flatMap(([key, entry]) => {
    const path = prefix ? `${prefix}.${key}` : key;

    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      return messagesAt(entry, path);
    }

    return [[path, entry]];
  });
}

function placeholders(message) {
  if (typeof message !== 'string') {
    return [];
  }

  return [...new Set([...message.matchAll(/{{\s*-?\s*([^},\s]+)/g)].map(match => match[1]))].sort();
}

function check(reference, translation) {
  const source = new Map(messagesAt(read(reference)));
  const target = new Map(messagesAt(read(translation)));

  for (const [key, message] of source) {
    // Locale-specific cardinal/ordinal keys may supply a different set of plural forms.
    const plural = /_(?:ordinal_)?(?:zero|one|two|few|many|other)$/.exec(key);
    const fallback = plural && key.replace(/_(zero|one|two|few|many|other)$/, '_other');
    const translated = target.get(key) ?? (fallback ? target.get(fallback) : undefined);

    if (typeof translated !== typeof message || String(placeholders(translated)) !== String(placeholders(message))) {
      console.error(`${translation.pathname} has a missing or incompatible translation for ${key}`);
      process.exitCode = 1;
    }
  }
}

const locales = new URL('../client/src/i18n/locales/', import.meta.url);
const english = new URL('en/', locales);
const namespaces = readdirSync(english).filter(file => file.endsWith('.json'));

for (const language of readdirSync(locales, { withFileTypes: true })) {
  if (language.isDirectory() && language.name !== 'en') {
    for (const namespace of namespaces) {
      check(new URL(namespace, english), new URL(`${language.name}/${namespace}`, locales));
    }
  }
}

const serverLocales = new URL('../server/i18n/', import.meta.url);

for (const file of readdirSync(serverLocales).filter(file => file.endsWith('.json') && file !== 'en.json')) {
  check(new URL('en.json', serverLocales), new URL(file, serverLocales));
}
