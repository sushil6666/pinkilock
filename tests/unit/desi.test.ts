/**
 * Desi vibe (D133). The lists and rules exist twice (SQL and src/domain/desi.ts) and must agree:
 * tests/db/desi_cases.sql is generated from this file and run through the SQL by tests/db/desi.sql.
 * Regenerate: UPDATE_CASES=1 npm run test:unit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { AppError } from '../../src/domain/errors';
import { DESI_CASES, PICKS, STICKERS, STICKER_GROUPS, TRIBES, checkDesi, desiScore, emptyDesi, samePicks, sharedStickers, type CardDesi } from '../../src/domain/desi';
import { en } from '../../src/i18n/en';

const ROOT = join(__dirname, '..', '..');
const q = (s: string | null) => (s === null ? 'null' : `'${s.replace(/'/g, "''")}'`);
const arr = (xs: (string | null)[]) => `array[${xs.map(q).join(', ')}]::text[]`;
const codeOf = (fn: () => unknown): string => {
  try {
    fn();
    return '';
  } catch (e) {
    return e instanceof AppError ? e.code : String(e);
  }
};

test('each shared case gives the same answer here', () => {
  for (const [d, want] of DESI_CASES) assert.equal(codeOf(() => checkDesi(d)), want, JSON.stringify(d));
});

test('the lists hold together', () => {
  assert.equal(new Set(STICKERS.map((s) => s.id)).size, STICKERS.length);
  assert.equal(new Set(TRIBES.map((s) => s.id)).size, TRIBES.length);
  for (const g of STICKER_GROUPS) assert.ok(STICKERS.filter((s) => s.group === g).length >= 8, `${g} has enough stickers`);
  // Culture, never caste: no sticker or tribe is a caste or community name from Roots.
  for (const word of ['brahmin', 'bania', 'rajput', 'jat', 'caste', 'gotra']) {
    assert.ok(![...STICKERS, ...TRIBES].some((x) => x.id.includes(word) || x.label.toLowerCase().includes(word)), word);
  }
  for (const p of PICKS) assert.ok(en.desi.picks[p].a && en.desi.picks[p].b, `${p} has both sides in English`);
});

const me = { ...emptyDesi(), stickers: ['biryani', 'pujo', 'maach', 'metro_kid'], tribe: 'bong', picks: ['a', 'b', 'a', null, 'a', 'b'] as CardDesi['picks'] };
const them: CardDesi = { stickers: ['pujo', 'maach', 'chai', 'biryani'], tribe: 'bong', picks: ['a', 'a', 'a', 'b', null, 'b'] };

test('shared stickers, same picks and the Discover lift', () => {
  assert.deepEqual(sharedStickers(me, them), ['pujo', 'maach', 'biryani']);
  assert.deepEqual(samePicks(me, them), { same: ['trip', 'food', 'sunday'], both: 4 });
  assert.equal(desiScore(me, them), 3, 'three shared stickers; the tribe counts only when asked for');
  assert.equal(desiScore({ ...me, prefTribe: 'first' }, them), 5);
  assert.equal(desiScore(null, them), 0);
  assert.deepEqual(samePicks(me, null), { same: [], both: 0 });
});

test('the SQL copy of the shared tables is up to date', () => {
  const file = join(ROOT, 'tests', 'db', 'desi_cases.sql');
  const want = [
    '-- Generated from src/domain/desi.ts. Do not edit: UPDATE_CASES=1 npm run test:unit',
    'create temp table desi_cases (n int, stickers text[], tribe text, picks text[], pref_tribe text, want text);',
    'insert into desi_cases values',
    DESI_CASES.map(([d, w], i) => `  (${i + 1}, ${arr(d.stickers)}, ${q(d.tribe)}, ${arr(d.picks)}, ${q(d.prefTribe)}, ${q(w)})`).join(',\n') + ';',
    'create temp table desi_lists (kind text, items text[]);',
    'insert into desi_lists values',
    `  ('stickers', ${arr(STICKERS.map((s) => s.id))}),`,
    `  ('tribes', ${arr(TRIBES.map((s) => s.id))});`,
    '',
  ].join('\n');
  if (process.env.UPDATE_CASES) writeFileSync(file, want);
  assert.ok(existsSync(file), 'tests/db/desi_cases.sql is missing: UPDATE_CASES=1 npm run test:unit');
  assert.equal(readFileSync(file, 'utf8'), want, 'tests/db/desi_cases.sql is stale: UPDATE_CASES=1 npm run test:unit');
});
