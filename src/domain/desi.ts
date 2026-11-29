/**
 * Desi vibe (D133): finding your people by culture, the Gen Z way, beside Roots (D132). All of it is
 * optional and picked, never typed.
 *
 *   * Vibe stickers: up to six from STICKERS (food, festivals, home vibes). A card shows them, and the
 *     ones we share glow gold ("3 same vibes").
 *   * Tribe: one of TRIBES, the names people from a state or language call themselves (Bong, Mallu,
 *     Gujju, Desi abroad...). A pill on the card. "My tribe first" lifts the same tribe on Discover.
 *   * This or that: six quick pairs (PICKS). A card says "5 of 6 same picks", and which, behind More.
 *
 * Shared stickers and a shared tribe (when asked for "first") order Discover after Boosts, Pink Gold
 * and Roots; nothing here ever hides anyone or touches a Trust Score or Cosmic match.
 *
 * The server is the authority: supabase/migrations/20261129000002_desi_vibe.sql has the same lists
 * and rules with the same error codes; tests/unit/desi.test.ts writes tests/db/desi_cases.sql.
 */
import { AppError } from './errors';

export type StickerGroup = 'food' | 'fest' | 'home';
export interface Sticker { id: string; emoji: string; label: string; group: StickerGroup }

export const STICKERS: Sticker[] = [
  { id: 'biryani', emoji: '🍛', label: 'Biryani is a personality', group: 'food' },
  { id: 'chai', emoji: '🍵', label: 'Cutting chai > therapy', group: 'food' },
  { id: 'filter_coffee', emoji: '☕', label: 'Filter coffee loyalist', group: 'food' },
  { id: 'momos', emoji: '🥟', label: 'Momo maniac', group: 'food' },
  { id: 'maach', emoji: '🐟', label: 'Maach-bhaat forever', group: 'food' },
  { id: 'sadhya', emoji: '🍌', label: 'Banana leaf meals', group: 'food' },
  { id: 'paratha', emoji: '🫓', label: 'Paratha Sundays', group: 'food' },
  { id: 'street_food', emoji: '🌶️', label: 'Street food over fine dining', group: 'food' },
  { id: 'mango', emoji: '🥭', label: 'Mango season ultra', group: 'food' },
  { id: 'mom_food', emoji: '🍱', label: 'Ghar ka khana supremacy', group: 'food' },
  { id: 'diwali', emoji: '🪔', label: 'Diwali lights', group: 'fest' },
  { id: 'pujo', emoji: '🌺', label: 'Pujo pandal hopper', group: 'fest' },
  { id: 'onam', emoji: '🛶', label: 'Onam sadhya', group: 'fest' },
  { id: 'eid', emoji: '🌙', label: 'Eid biryani run', group: 'fest' },
  { id: 'christmas', emoji: '🎄', label: 'Christmas cake season', group: 'fest' },
  { id: 'ganpati', emoji: '🐘', label: 'Ganpati visarjan', group: 'fest' },
  { id: 'pongal', emoji: '🌾', label: 'Pongal and kolams', group: 'fest' },
  { id: 'lohri', emoji: '🔥', label: 'Lohri bonfire', group: 'fest' },
  { id: 'bihu', emoji: '🥁', label: 'Bihu beats', group: 'fest' },
  { id: 'holi', emoji: '🎨', label: 'Holi chaos', group: 'fest' },
  { id: 'kites', emoji: '🪁', label: 'Kite fights on the terrace', group: 'fest' },
  { id: 'garba', emoji: '💃', label: 'Garba all nine nights', group: 'fest' },
  { id: 'small_town', emoji: '🚂', label: 'Small-town heart', group: 'home' },
  { id: 'metro_kid', emoji: '🏙️', label: 'Metro kid', group: 'home' },
  { id: 'regional_cinema', emoji: '🎬', label: 'Regional cinema stan', group: 'home' },
  { id: 'old_songs', emoji: '📻', label: 'Old Bollywood on loop', group: 'home' },
  { id: 'gully_cricket', emoji: '🏏', label: 'Gully cricket legend', group: 'home' },
  { id: 'mother_tongue', emoji: '🗣️', label: 'Mother tongue at home', group: 'home' },
  { id: 'joint_family', emoji: '🏡', label: 'Big family energy', group: 'home' },
  { id: 'desi_abroad', emoji: '✈️', label: 'Desi abroad, heart at home', group: 'home' },
];
export const STICKERS_MAX = 6;
export const STICKER_GROUPS: StickerGroup[] = ['food', 'fest', 'home'];

export interface Tribe {
  id: string; emoji: string; label: string;
  /** A friendly hello in the tribe's own words, shown when two people share the tribe (D134). */
  hello: string;
}
/** What people call themselves, kindly. Each is a pick; "None" is simply no tribe. */
export const TRIBES: Tribe[] = [
  { id: 'bong', emoji: '🐟', label: 'Bong' , hello: 'Ki khobor?' },
  { id: 'mallu', emoji: '🌴', label: 'Mallu' , hello: 'Sukhamano?' },
  { id: 'tamizh', emoji: '🪷', label: 'Tamizh' , hello: 'Vanakkam! Eppadi irukeenga?' },
  { id: 'telugu', emoji: '🌶️', label: 'Telugu' , hello: 'Ela unnaru?' },
  { id: 'kannadiga', emoji: '🐘', label: 'Kannadiga' , hello: 'Hegiddira?' },
  { id: 'gujju', emoji: '🪁', label: 'Gujju' , hello: 'Kem cho?' },
  { id: 'marathi', emoji: '🚩', label: 'Marathi' , hello: 'Kasa kay?' },
  { id: 'punjabi', emoji: '🥁', label: 'Punjabi' , hello: 'Ki haal chaal?' },
  { id: 'odia', emoji: '🛕', label: 'Odia' , hello: 'Kemiti achha?' },
  { id: 'bihari', emoji: '🌾', label: 'Bihari' , hello: 'Ka haal ba?' },
  { id: 'up', emoji: '🕌', label: 'UP wale' , hello: 'Aur batao, kaise ho?' },
  { id: 'rajasthani', emoji: '🐪', label: 'Rajasthani' , hello: 'Khamma ghani!' },
  { id: 'pahadi', emoji: '🏔️', label: 'Pahadi' , hello: 'Kas chha?' },
  { id: 'dilli', emoji: '🚇', label: 'Dilli' , hello: 'Aur bhai, kya scene?' },
  { id: 'bambaiyya', emoji: '🌊', label: 'Bambaiyya' , hello: 'Kya bolta, bhidu?' },
  { id: 'goan', emoji: '🏖️', label: 'Goan' , hello: 'Kitem khobor?' },
  { id: 'assamese', emoji: '🍃', label: 'Assamese' , hello: 'Kene asa?' },
  { id: 'north_east', emoji: '⛰️', label: 'North East' , hello: 'Hello from the hills!' },
  { id: 'kashmiri', emoji: '❄️', label: 'Kashmiri' , hello: 'Vaaray chhiv?' },
  { id: 'desi_abroad', emoji: '✈️', label: 'Desi abroad' , hello: 'Ghar ki yaad aati hai?' },
];

/** Six quick pairs. The words are in `desi.picks` (i18n); here only the ids. */
export const PICKS = ['trip', 'film', 'food', 'fest', 'family', 'sunday'] as const;
export type PickId = (typeof PICKS)[number];
export type PickAnswer = 'a' | 'b' | null;

export type TribePref = 'any' | 'first';

export interface CardDesi {
  stickers: string[];
  tribe: string | null;
  /** One answer per PICKS entry, in order; null where skipped. */
  picks: PickAnswer[];
}

export interface MyDesi extends CardDesi {
  prefTribe: TribePref;
}

/** From my_desi() (snake_case jsonb), or null. */
export function desiFrom(j: Record<string, unknown> | null | undefined): MyDesi | null {
  if (!j) return null;
  const picks = (j.picks as PickAnswer[] | null) ?? [];
  return {
    stickers: (j.stickers as string[] | null) ?? [], tribe: (j.tribe as string | null) ?? null,
    picks: PICKS.map((_, i) => picks[i] ?? null), prefTribe: j.pref_tribe === 'first' ? 'first' : 'any',
  };
}

export const emptyDesi = (): MyDesi => ({ stickers: [], tribe: null, picks: PICKS.map(() => null), prefTribe: 'any' });
export const cardOfDesi = ({ prefTribe: _p, ...card }: MyDesi): CardDesi => card;

export const stickerOf = (id: string): Sticker | undefined => STICKERS.find((s) => s.id === id);
export const tribeOf = (id: string | null | undefined): Tribe | undefined => TRIBES.find((t) => t.id === id);

/** Throws the coded error save_desi would. */
export function checkDesi(d: MyDesi): void {
  const ids = new Set(STICKERS.map((s) => s.id));
  if (d.stickers.length > STICKERS_MAX || new Set(d.stickers).size !== d.stickers.length || d.stickers.some((s) => !ids.has(s))) throw new AppError('PL257');
  if (d.tribe !== null && !tribeOf(d.tribe)) throw new AppError('PL258');
  if (d.picks.length !== PICKS.length || d.picks.some((p) => p !== null && p !== 'a' && p !== 'b')) throw new AppError('PL259');
  if (d.prefTribe !== 'any' && d.prefTribe !== 'first') throw new AppError('PL260');
}

export function desiOk(d: MyDesi): boolean {
  try {
    checkDesi(d);
    return true;
  } catch {
    return false;
  }
}

export const sharedStickers = (mine: CardDesi | null | undefined, theirs: CardDesi | null | undefined): string[] =>
  mine && theirs ? theirs.stickers.filter((s) => mine.stickers.includes(s)) : [];

/** The pairs we both answered, and how many the same. */
export function samePicks(mine: CardDesi | null | undefined, theirs: CardDesi | null | undefined): { same: PickId[]; both: number } {
  if (!mine || !theirs) return { same: [], both: 0 };
  const both = PICKS.filter((_, i) => mine.picks[i] && theirs.picks[i]);
  return { same: both.filter((p) => mine.picks[PICKS.indexOf(p)] === theirs.picks[PICKS.indexOf(p)]), both: both.length };
}

/**
 * How far up Discover a card comes for me after Roots (private.desi_score in SQL): one per shared
 * sticker, up to three, and two for the same tribe when I asked for "My tribe first".
 */
export function desiScore(mine: MyDesi | null | undefined, theirs: CardDesi | null | undefined): number {
  if (!mine || !theirs) return 0;
  return Math.min(sharedStickers(mine, theirs).length, 3) + (mine.prefTribe === 'first' && !!mine.tribe && mine.tribe === theirs.tribe ? 2 : 0);
}

/**
 * The desi vibe quiz (D134): five quick questions, each answer one sticker. The result is a set of
 * stickers to start from (the person still saves them) and a vibe name from the group most picked.
 * The question words are in `desi.quiz` (i18n); the answers show the sticker itself.
 */
export const QUIZ = [
  { id: 'morning', options: ['chai', 'filter_coffee', 'paratha', 'gully_cricket'] },
  { id: 'plate', options: ['biryani', 'momos', 'maach', 'sadhya', 'street_food', 'mom_food'] },
  { id: 'fest', options: ['diwali', 'pujo', 'onam', 'eid', 'christmas', 'garba', 'lohri', 'pongal', 'bihu'] },
  { id: 'home', options: ['small_town', 'metro_kid', 'joint_family', 'desi_abroad'] },
  { id: 'night', options: ['regional_cinema', 'old_songs', 'mango', 'mother_tongue'] },
] as const;
export type QuizId = (typeof QUIZ)[number]['id'];

/** The stickers and the vibe name ('food' | 'fest' | 'home') for a set of answers (null = skipped). */
export function quizResult(answers: (string | null)[]): { stickers: string[]; vibe: StickerGroup | null } {
  const stickers = [...new Set(QUIZ.flatMap((q, i) => {
    const a = answers[i];
    return a && (q.options as readonly string[]).includes(a) ? [a] : [];
  }))].slice(0, STICKERS_MAX);
  const count = (g: StickerGroup) => stickers.filter((s) => stickerOf(s)?.group === g).length;
  const best = STICKER_GROUPS.reduce<StickerGroup | null>((b, g) => (count(g) > (b ? count(b) : 0) ? g : b), null);
  return { stickers, vibe: best };
}

/** The hello for two people of the same tribe, or null. */
export function sharedHello(mine: CardDesi | null | undefined, theirs: CardDesi | null | undefined): Tribe | null {
  const tribe = tribeOf(theirs?.tribe);
  return tribe && mine?.tribe === tribe.id ? tribe : null;
}

/** [desi, error code or ''] for checkDesi and save_desi (tests/db/desi.sql). */
const D = (over: Partial<MyDesi>): MyDesi => ({ ...emptyDesi(), ...over });
export const DESI_CASES: [MyDesi, string][] = [
  [D({}), ''],
  [D({ stickers: ['biryani', 'pujo', 'maach'], tribe: 'bong', picks: ['a', 'b', null, 'a', 'a', 'b'], prefTribe: 'first' }), ''],
  [D({ stickers: ['chai', 'filter_coffee', 'momos', 'mango', 'holi', 'metro_kid'] }), ''],
  [D({ stickers: ['chai', 'filter_coffee', 'momos', 'mango', 'holi', 'metro_kid', 'garba'] }), 'PL257'],
  [D({ stickers: ['chai', 'chai'] }), 'PL257'],
  [D({ stickers: ['brahmin'] }), 'PL257'],
  [D({ tribe: 'brahmin' }), 'PL258'],
  [D({ tribe: '' }), 'PL258'],
  [D({ picks: ['a', 'b'] }), 'PL259'],
  [D({ picks: ['a', 'b', 'c', null, null, null] as PickAnswer[] }), 'PL259'],
  [D({ prefTribe: 'only' as TribePref }), 'PL260'],
];
