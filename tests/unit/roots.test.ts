/**
 * Roots (D132). The lists and rules exist twice (SQL and src/domain/roots.ts) and must agree:
 * tests/db/roots_cases.sql is generated from this file and run through the SQL by tests/db/roots.sql.
 * Regenerate: UPDATE_CASES=1 npm run test:unit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { AppError } from '../../src/domain/errors';
import {
  COMMUNITIES, HOME_STATES, NO_PREFS, RELIGIONS, ROOTS_CASES, SPOKEN, checkRoots, communitiesOf, rootsAllow, rootsLine, rootsScore, sharedLanguages,
  type CardRoots,
} from '../../src/domain/roots';
import { LANGUAGES } from '../../src/i18n/languages';
import { CITIES } from '../../src/domain/countries';

const ROOT = join(__dirname, '..', '..');
const q = (s: string | null) => (s === null ? 'null' : `'${s.replace(/'/g, "''")}'`);
const arr = (xs: string[]) => `array[${xs.map(q).join(', ')}]::text[]`;
const codeOf = (fn: () => unknown): string => {
  try {
    fn();
    return '';
  } catch (e) {
    return e instanceof AppError ? e.code : String(e);
  }
};

test('each shared case gives the same answer here', () => {
  for (const [r, agreed, want] of ROOTS_CASES) assert.equal(codeOf(() => checkRoots(r, agreed)), want, JSON.stringify(r));
});

test('the lists hold together', () => {
  assert.equal(SPOKEN.length, 23, 'the app\'s 23 languages');
  assert.deepEqual(SPOKEN, LANGUAGES.map((l) => l.tag));
  assert.equal(new Set(HOME_STATES).size, HOME_STATES.length);
  for (const c of CITIES) assert.ok(HOME_STATES.includes(c.state), `${c.name}'s state ${c.state} is on the list`);
  for (const r of RELIGIONS) {
    const list = communitiesOf(r);
    assert.equal(new Set(list).size, list.length, `${r} has no repeats`);
    assert.equal(list.at(-1), 'Other');
    // Communities are broad groups people name themselves, never a gotra.
    assert.ok(list.every((c) => !/gotra/i.test(c)));
  }
  assert.deepEqual(communitiesOf('Jedi'), []);
  assert.ok(COMMUNITIES.Hindu.includes('Brahmin') && COMMUNITIES.Hindu.includes('Bania'));
});

const me: CardRoots = { religion: 'Hindu', community: 'Brahmin', languages: ['or', 'hi'], homeState: 'Odisha', hometown: 'Cuttack' };
const same: CardRoots = { religion: 'Hindu', community: 'Brahmin', languages: ['or'], homeState: 'Odisha', hometown: null };
const other: CardRoots = { religion: 'Muslim', community: null, languages: ['ur', 'hi'], homeState: 'Telangana', hometown: null };
const unsaid: CardRoots = { religion: 'Hindu', community: null, languages: ['ta'], homeState: null, hometown: null };

test('"only" lets through only people who share it', () => {
  assert.ok(rootsAllow(me, NO_PREFS, other));
  assert.ok(rootsAllow(me, NO_PREFS, null), 'with no preference, a card without roots shows');
  assert.ok(!rootsAllow(me, { ...NO_PREFS, religion: 'only' }, null));
  assert.ok(rootsAllow(me, { ...NO_PREFS, religion: 'only' }, same));
  assert.ok(!rootsAllow(me, { ...NO_PREFS, religion: 'only' }, other));
  assert.ok(rootsAllow(me, { ...NO_PREFS, community: 'only' }, same));
  assert.ok(!rootsAllow(me, { ...NO_PREFS, community: 'only' }, unsaid), '"Prefer not to say" shares no community');
  assert.ok(!rootsAllow({ ...me, community: 'Other' }, { ...NO_PREFS, community: 'only' }, { ...same, community: 'Other' }), '"Other" is not a shared community');
  assert.ok(rootsAllow(me, { ...NO_PREFS, language: 'only' }, other), 'Hindi is shared');
  assert.ok(!rootsAllow(me, { ...NO_PREFS, language: 'only' }, unsaid));
});

test('"first" lifts shared roots, and a shared home state always lifts a little', () => {
  assert.equal(rootsScore(me, NO_PREFS, same), 1);
  assert.equal(rootsScore(me, NO_PREFS, other), 0);
  assert.equal(rootsScore(me, { religion: 'first', community: 'first', language: 'first' }, same), 9);
  assert.equal(rootsScore(me, { religion: 'first', community: 'any', language: 'first' }, other), 2);
  assert.equal(rootsScore({ ...me, homeState: 'Outside India' }, NO_PREFS, { ...same, homeState: 'Outside India' }), 0);
  assert.equal(rootsScore(null, NO_PREFS, same), 0);
});

test('the card line and the shared languages', () => {
  assert.equal(rootsLine(me), 'Hindu · Brahmin · Odisha');
  assert.equal(rootsLine(unsaid), 'Hindu');
  assert.equal(rootsLine(null), '');
  assert.deepEqual(sharedLanguages(me, other), ['hi']);
  assert.deepEqual(sharedLanguages(me, null), []);
});

test('the SQL copy of the shared tables is up to date', () => {
  const file = join(ROOT, 'tests', 'db', 'roots_cases.sql');
  const want = [
    '-- Generated from src/domain/roots.ts. Do not edit: UPDATE_CASES=1 npm run test:unit',
    'create temp table roots_cases (n int, religion text, community text, languages text[], home_state text, hometown text,',
    '  pref_religion text, pref_community text, pref_language text, agree boolean, want text);',
    'insert into roots_cases values',
    ROOTS_CASES.map(([r, agreed, w], i) => `  (${i + 1}, ${q(r.religion)}, ${q(r.community)}, ${arr(r.languages)}, ${q(r.homeState)}, ${q(r.hometown)}, `
      + `${q(r.prefs.religion)}, ${q(r.prefs.community)}, ${q(r.prefs.language)}, ${agreed}, ${q(w)})`).join(',\n') + ';',
    'create temp table roots_lists (kind text, religion text, items text[]);',
    'insert into roots_lists values',
    [
      `  ('religions', null, ${arr([...RELIGIONS])})`,
      `  ('states', null, ${arr(HOME_STATES)})`,
      `  ('languages', null, ${arr(SPOKEN)})`,
      ...RELIGIONS.map((r) => `  ('communities', ${q(r)}, ${arr(communitiesOf(r))})`),
    ].join(',\n') + ';',
    '',
  ].join('\n');
  if (process.env.UPDATE_CASES) writeFileSync(file, want);
  assert.ok(existsSync(file), 'tests/db/roots_cases.sql is missing: UPDATE_CASES=1 npm run test:unit');
  assert.equal(readFileSync(file, 'utf8'), want, 'tests/db/roots_cases.sql is stale: UPDATE_CASES=1 npm run test:unit');
});
