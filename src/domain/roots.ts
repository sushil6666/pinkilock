/**
 * Roots (D132): religion, community, languages and where I am from, the way Indian matrimony
 * apps ask, and what I want Discover to do with them.
 *
 *   * Religion is required (a pick from RELIGIONS; "Spiritual" and "No religion" are on it).
 *   * Community is optional: a pick from that religion's list, "Other", or "Prefer not to say"
 *     (null). Never typed, never a sub-caste or gotra, and never part of Cosmic match (D129).
 *   * Languages I speak: up to five of the app's 23 languages (src/i18n/languages.ts).
 *   * Home state (a pick) and hometown (a place name, the same rule as an own area, D087).
 *   * Discover preferences, one each for religion, community and language: any (default),
 *     first (shared ones come first) or only (only people who share it, both ways: a card is also
 *     hidden from me when its owner asked for "only" and I do not share it). A shared home state
 *     always lifts a card a little. Nothing here ever changes a Trust Score.
 *   * Religion and community are sensitive personal data (DPDP Act): saving them needs their own
 *     consent, the `roots` consent, and they are in my data download (O24: lawyer review).
 *
 * The server is the authority: supabase/migrations/20261129000001_roots.sql has the same lists
 * and rules with the same error codes. tests/unit/roots.test.ts writes tests/db/roots_cases.sql
 * from this file and tests/db/roots.sql checks the SQL against it.
 */
import { AppError } from './errors';
import { customAreaOk } from './profile';
import { LANGUAGES } from '../i18n/languages';

export const RELIGIONS = ['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Parsi', 'Jewish', 'Spiritual', 'No religion', 'Other'] as const;
export type Religion = (typeof RELIGIONS)[number];

/** Each religion's communities, as people name them themselves. "Other" and "Prefer not to say" are offered for every religion. */
export const COMMUNITIES: Record<Religion, string[]> = {
  Hindu: [
    'Brahmin', 'Rajput', 'Kshatriya', 'Bania', 'Agarwal', 'Marwari', 'Maheshwari', 'Gupta', 'Kayastha', 'Khatri', 'Arora', 'Sindhi',
    'Jat', 'Gujjar', 'Yadav', 'Kurmi', 'Bhumihar', 'Maratha', 'Kunbi', 'Patel', 'Lingayat', 'Vokkaliga', 'Reddy', 'Kamma', 'Kapu',
    'Velama', 'Naidu', 'Nair', 'Ezhava', 'Iyer', 'Iyengar', 'Chettiar', 'Mudaliar', 'Pillai', 'Nadar', 'Gounder', 'Vanniyar', 'Thevar',
    'Karana', 'Khandayat', 'Baidya', 'Scheduled Caste', 'Scheduled Tribe',
  ],
  Muslim: ['Sunni', 'Shia', 'Syed', 'Sheikh', 'Pathan', 'Ansari', 'Qureshi', 'Memon', 'Bohra', 'Khoja', 'Mappila'],
  Christian: ['Catholic', 'Protestant', 'Syrian Christian', 'Orthodox', 'Pentecostal', 'CSI', 'Born Again'],
  Sikh: ['Jat Sikh', 'Khatri Sikh', 'Arora Sikh', 'Ramgarhia', 'Saini', 'Mazhabi', 'Ravidasia'],
  Buddhist: ['Navayana', 'Mahayana', 'Theravada', 'Vajrayana'],
  Jain: ['Digambar', 'Shwetambar', 'Oswal', 'Porwal', 'Agarwal Jain'],
  Parsi: ['Parsi', 'Irani'],
  Jewish: ['Bene Israel', 'Cochin Jewish', 'Baghdadi Jewish'],
  Spiritual: [],
  'No religion': [],
  Other: [],
};
export const OTHER_COMMUNITY = 'Other';

/** The states and union territories, spelled as in src/domain/countries.ts, then "Outside India". */
export const HOME_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh',
  'Lakshadweep', 'Puducherry', 'Outside India',
];

/** The languages a person can say they speak: the app's own 23 (D102), by tag. */
export const SPOKEN = LANGUAGES.map((l) => l.tag);
export const SPOKEN_MAX = 5;

export type RootsPref = 'any' | 'first' | 'only';
export const ROOTS_PREFS: RootsPref[] = ['any', 'first', 'only'];

export interface RootsPrefs {
  religion: RootsPref;
  community: RootsPref;
  language: RootsPref;
}
export const NO_PREFS: RootsPrefs = { religion: 'any', community: 'any', language: 'any' };

/** What a card shows. Community is absent when the owner prefers not to say. */
export interface CardRoots {
  religion: string;
  community: string | null;
  languages: string[];
  homeState: string | null;
  hometown: string | null;
}

/** Mine, with what Discover does with it. */
export interface MyRoots extends CardRoots {
  prefs: RootsPrefs;
}

/** The part of mine a card shows. */
export const cardOf = ({ prefs: _p, ...card }: MyRoots): CardRoots => card;

/** From my_roots() (snake_case jsonb), or null. */
export function rootsFrom(j: Record<string, unknown> | null | undefined): MyRoots | null {
  if (!j || typeof j.religion !== 'string') return null;
  const prefs = (j.prefs ?? {}) as Record<string, RootsPref>;
  return {
    religion: j.religion, community: (j.community as string | null) ?? null, languages: (j.languages as string[] | null) ?? [],
    homeState: (j.home_state as string | null) ?? null, hometown: (j.hometown as string | null) ?? null,
    prefs: { religion: prefs.religion ?? 'any', community: prefs.community ?? 'any', language: prefs.language ?? 'any' },
  };
}

export const emptyRoots = (): MyRoots => ({ religion: '', community: null, languages: [], homeState: null, hometown: null, prefs: { ...NO_PREFS } });

export const communitiesOf = (religion: string): string[] =>
  (RELIGIONS as readonly string[]).includes(religion) ? [...COMMUNITIES[religion as Religion], OTHER_COMMUNITY] : [];

/** Throws the coded error roots_save would. `agreed` is the roots consent. */
export function checkRoots(r: MyRoots, agreed: boolean): void {
  if (!agreed) throw new AppError('PL254');
  if (!(RELIGIONS as readonly string[]).includes(r.religion)) throw new AppError('PL249');
  if (r.community !== null && !communitiesOf(r.religion).includes(r.community)) throw new AppError('PL250');
  if (r.languages.length > SPOKEN_MAX || new Set(r.languages).size !== r.languages.length || r.languages.some((l) => !SPOKEN.includes(l))) throw new AppError('PL251');
  if (r.homeState !== null && !HOME_STATES.includes(r.homeState)) throw new AppError('PL252');
  if (r.hometown !== null && !customAreaOk(r.hometown)) throw new AppError('PL253');
  if ([r.prefs.religion, r.prefs.community, r.prefs.language].some((p) => !ROOTS_PREFS.includes(p))) throw new AppError('PL255');
}

/** True when checkRoots would let it through. */
export function rootsOk(r: MyRoots, agreed: boolean): boolean {
  try {
    checkRoots(r, agreed);
    return true;
  } catch {
    return false;
  }
}

const sameCommunity = (a: CardRoots, b: CardRoots) =>
  !!a.community && a.community !== OTHER_COMMUNITY && a.community === b.community && a.religion === b.religion;
const shareLanguage = (a: CardRoots, b: CardRoots) => a.languages.some((l) => b.languages.includes(l));

/** The languages two people share, in my order. */
export const sharedLanguages = (mine: CardRoots | null | undefined, theirs: CardRoots | null | undefined): string[] =>
  mine && theirs ? mine.languages.filter((l) => theirs.languages.includes(l)) : [];

/**
 * Whether my "only" preferences let this card through (private.roots_allow in SQL). A card with
 * no roots yet passes "any" only. The server also applies the other person's "only" to me.
 */
export function rootsAllow(mine: CardRoots | null | undefined, prefs: RootsPrefs, theirs: CardRoots | null | undefined): boolean {
  if (prefs.religion !== 'only' && prefs.community !== 'only' && prefs.language !== 'only') return true;
  if (!mine || !theirs) return false;
  if (prefs.religion === 'only' && mine.religion !== theirs.religion) return false;
  if (prefs.community === 'only' && !sameCommunity(mine, theirs)) return false;
  if (prefs.language === 'only' && !shareLanguage(mine, theirs)) return false;
  return true;
}

/**
 * How far up Discover a card comes for me (private.roots_score in SQL), after Boosts and Pink Gold:
 * 4 for a shared religion, 2 for a shared community, 2 for a shared language when I asked for it
 * "first" (or "only"), and 1 for the same home state, always.
 */
export function rootsScore(mine: CardRoots | null | undefined, prefs: RootsPrefs, theirs: CardRoots | null | undefined): number {
  if (!mine || !theirs) return 0;
  return (prefs.religion !== 'any' && mine.religion === theirs.religion ? 4 : 0)
    + (prefs.community !== 'any' && sameCommunity(mine, theirs) ? 2 : 0)
    + (prefs.language !== 'any' && shareLanguage(mine, theirs) ? 2 : 0)
    + (!!mine.homeState && mine.homeState !== 'Outside India' && mine.homeState === theirs.homeState ? 1 : 0);
}

/** The one line a card shows: "Hindu · Brahmin · Odisha". */
export const rootsLine = (r: CardRoots | null | undefined): string =>
  r ? [r.religion, r.community, r.homeState].filter(Boolean).join(' · ') : '';

/** [roots, agreed, error code or ''] for checkRoots and roots_save (tests/db/roots.sql). */
const R = (over: Partial<MyRoots>): MyRoots => ({ ...emptyRoots(), religion: 'Hindu', ...over });
export const ROOTS_CASES: [MyRoots, boolean, string][] = [
  [R({}), true, ''],
  [R({ community: 'Brahmin', languages: ['or', 'hi'], homeState: 'Odisha', hometown: 'Cuttack' }), true, ''],
  [R({ religion: 'Muslim', community: 'Bohra', languages: ['gu'] }), true, ''],
  [R({ religion: 'No religion' }), true, ''],
  [R({ religion: 'Sikh', community: 'Other' }), true, ''],
  [R({ prefs: { religion: 'only', community: 'first', language: 'first' } }), true, ''],
  [R({}), false, 'PL254'],
  [R({ religion: '' }), true, 'PL249'],
  [R({ religion: 'Jedi' }), true, 'PL249'],
  [R({ community: 'Bohra' }), true, 'PL250'],
  [R({ community: 'Iyer gotra Kashyap' }), true, 'PL250'],
  [R({ religion: 'Spiritual', community: 'Brahmin' }), true, 'PL250'],
  [R({ languages: ['or', 'or'] }), true, 'PL251'],
  [R({ languages: ['xx'] }), true, 'PL251'],
  [R({ languages: ['en', 'hi', 'bn', 'mr', 'te', 'ta'] }), true, 'PL251'],
  [R({ homeState: 'Atlantis' }), true, 'PL252'],
  [R({ hometown: 'insta riya' }), true, 'PL253'],
  [R({ hometown: 'Bo' }), true, 'PL253'],
  [R({ prefs: { religion: 'always' as RootsPref, community: 'any', language: 'any' } }), true, 'PL255'],
];
