import assert from 'node:assert/strict';
import test from 'node:test';
import { withPluralFallbacks } from '../src/i18n/withPluralFallbacks.ts';

test('plural fallbacks preserve explicit, nested, and ordinal translations', () => {
  const input = {
    items: {
      apples_other: 'pommes',
      pears_other: 'poires',
      pears_many: 'beaucoup de poires',
      place_ordinal_other: 'e',
    },
  };

  const result = withPluralFallbacks(input, 'fr');

  assert.equal(result.items.apples_many, 'pommes');
  assert.equal(result.items.pears_many, 'beaucoup de poires');
  assert.equal(result.items.place_ordinal_many, undefined);
  assert.equal(input.items.apples_many, undefined);
  assert.equal(withPluralFallbacks(input, 'en'), input);
});
