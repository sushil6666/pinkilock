/**
 * Festive packs (D128): for a few days around a festival, Plans shows a pack of plan ideas that fit
 * it, and Couple mode's Today a festive challenge for the two. Christmas and New Year first, then Lohri,
 * Pongal and Bihu (D134, fixed dates). A festival with a lunar date (Pujo, Onam, Eid, Diwali, Holi,
 * Garba) needs its dates per year and joins when those are checked. A festival with a sticker makes
 * two people who both have it "festival buddies" on Discover during its days (D134).
 * In the app only, from the catalogue already offered in my city: no new table, no push.
 * Pure TypeScript: no React Native, so unit tests load it in plain Node. Words in `festivals.<id>`.
 */
import { ideasFor } from './ideas';
import type { MicroDateIdea } from './types';

export const FESTIVE_IDEAS = 3;

export interface Festival {
  id: 'christmas' | 'new_year' | 'lohri' | 'pongal' | 'bihu';
  emoji: string;
  /** First and last day, `MM-DD` in India's time; `to` before `from` runs over the new year. */
  from: string;
  to: string;
  /** Catalogue ideas that fit, best first; the first three offered in my city show. */
  ideas: readonly string[];
  /** The Desi vibe sticker of the festival (D134): two people who both have it are festival buddies. */
  sticker?: string;
}

export const FESTIVALS: readonly Festival[] = [
  { id: 'lohri', emoji: '🔥', from: '01-11', to: '01-13', sticker: 'lohri', ideas: ['chai_walk', 'sunset_spot', 'kulfi_gossip', 'night_market', 'playlist_swap', 'momo_stop'] },
  { id: 'pongal', emoji: '🌾', from: '01-14', to: '01-17', sticker: 'pongal', ideas: ['chai_walk', 'photo_walk', 'sunset_spot', 'bookstore_lap', 'ice_cream_lap', 'two_truths'] },
  { id: 'bihu', emoji: '🥁', from: '04-13', to: '04-16', sticker: 'bihu', ideas: ['karaoke_duet', 'chai_walk', 'sunset_spot', 'photo_walk', 'night_market', 'playlist_swap'] },
  { id: 'christmas', emoji: '🎄', from: '12-18', to: '12-26', sticker: 'christmas', ideas: ['night_market', 'photo_walk', 'dress_up_coffee', 'bookstore_lap', 'karaoke_duet', 'ice_cream_lap'] },
  { id: 'new_year', emoji: '🎆', from: '12-27', to: '01-01', ideas: ['sunset_spot', 'playlist_swap', 'dress_up_coffee', 'two_truths', 'photo_booth', 'chai_walk'] },
];

/** A moment's day in India's time, as `MM-DD`. */
export const monthDay = (at: number) => new Date(at + 330 * 60_000).toISOString().slice(5, 10);

/** The festival whose days include this moment, or null. */
export function festivalOn(at: number): Festival | null {
  const d = monthDay(at);
  return FESTIVALS.find((f) => (f.from <= f.to ? d >= f.from && d <= f.to : d >= f.from || d <= f.to)) ?? null;
}

/** Both of us have the festival's sticker in our Desi vibe (D134). */
export const festivalBuddies = (f: Festival | null, mine: { stickers: string[] } | null | undefined, theirs: { stickers: string[] } | null | undefined): boolean =>
  !!f?.sticker && !!mine?.stickers.includes(f.sticker) && !!theirs?.stickers.includes(f.sticker);

/** The pack's ideas offered in my city, at most three. */
export function festiveIdeas(f: Festival, country: string | undefined, city: string | undefined): MicroDateIdea[] {
  const offered = ideasFor(country, city);
  return f.ideas.flatMap((id) => offered.filter((i) => i.id === id)).slice(0, FESTIVE_IDEAS);
}
