/** The nouns of Pinkilock. Field names mirror the SQL columns in supabase/schema.sql. */
import type { CardRoots, MyRoots } from './roots';
import type { CardDesi } from './desi';

export type IdeaKind = 'video' | 'irl' | 'game';

export interface MicroDateIdea {
  id: string;
  title: string;
  emoji: string;
  minutes: number;
  kind: IdeaKind;
  blurb: string;
  /** Offered only in these countries (WP9); everywhere when left out. */
  countries?: string[];
  /** Offered only to people who live in these cities (a city idea); every city when left out. */
  cities?: string[];
}

/** One of CONTACT_KINDS in src/domain/contacts.ts (which kinds a person sees depends on their country). */
export type ContactKind = 'Instagram' | 'Snapchat' | 'WhatsApp' | 'Telegram' | 'Signal' | 'LINE' | 'KakaoTalk' | 'WeChat';

/** The public card. Nothing here is gated. */
export interface Profile {
  id: string;
  name: string;
  age: number;
  city: string;
  /** ISO country code (src/domain/countries.ts). */
  country?: string;
  area: string;
  pronouns: string;
  tagline: string;
  vibes: string[];
  ideaIds: string[];
  /** Two colours for the generated portrait; the prototype ships no photos of real people. */
  palette: [string, string];
  glyph: string;
  kept: number;
  flaked: number;
  /** Set when the score came from the analytics worker; absent in the mock, which computes it. */
  trustScore?: number;
  distanceKm: number;
  /** Median minutes this person takes to answer an ask (from the analytics worker); absent when unknown. */
  answerMinutes?: number | null;
  /** When this person is usually free (src/domain/freeWindows.ts); empty means any time. */
  freeWindows?: string[];
  /** Friends who vouched (market review), and the phrases they picked most. Never who. */
  vouchCount?: number;
  vouchPhrases?: string[];
  /** Whether this person has a duo, so a double can be offered (never with whom). */
  hasDuo?: boolean;
  /** A Pink Gold member right now (D115): only yes or no, never since when or why. */
  pinkGold?: boolean;
  /** Religion, community, languages, home state and hometown (D132); null until they are added. */
  roots?: CardRoots | null;
  /** Tribe, vibe stickers and this or that (D133); null until added. */
  desi?: CardDesi | null;
  /** How many extra photos exist. The photos themselves live behind the reveal. */
  photoCount: number;
  /**
   * Their face (D095): a short-lived signed link, given only because RLS let this person see it.
   * Absent or null means the drawn portrait.
   */
  faceUrl?: string | null;
}

/** What a kept promise unlocks. Only ever returned by Backend.getReveal. */
export interface Reveal {
  profileId: string;
  contactKind: ContactKind;
  contactHandle: string;
  /** They proved the handle is theirs by sending a code from it (D078). */
  contactVerified?: boolean;
  /**
   * Their approved photos (D088), each a short-lived signed link the server gave because RLS let
   * this person read it. The mock's made-up people have a caption, colours and a glyph instead.
   */
  photos: RevealPhoto[];
}

export interface RevealPhoto {
  url?: string;
  caption?: string;
  palette?: [string, string];
  glyph?: string;
}

/**
 * One of my own photos behind the lock (D088): waiting for a person to check it, approved (shown
 * after a kept promise), or held (shown to nobody). `url` is a short-lived link to my own file.
 */
export interface MyPhoto {
  id: string;
  status: 'pending' | 'approved' | 'held';
  url: string | null;
  /** When it was sent (ms). The face uses it to say when the next change is possible. */
  at?: number;
}

/** A photo picked on this phone, made into a JPEG of at most 1280 px by src/lib/photoPick.ts. */
export interface PickedPhoto {
  uri: string;
}

/** `ended`: closed by a block or an account deletion. Nobody's flake. */
export type InviteStatus = 'sent' | 'half_locked' | 'locked' | 'kept' | 'flaked' | 'declined' | 'expired' | 'ended';

export interface Invite {
  id: string;
  fromId: string;
  toId: string;
  ideaId: string;
  startsAt: number;
  minutes: number;
  place: string;
  note: string;
  status: InviteStatus;
  createdAt: number;
  expiresAt: number;
  firstPinkyBy: string | null;
  lockedAt: number | null;
  checkIns: string[];
  flakedBy: string | null;
  declinedBy: string | null;
  resolvedAt: number | null;
  /**
   * A double (docs/build-plan.md F3): the asker's duo partner and the asked person's. Absent or
   * null on a plan for two. `pinkies` is who has put a pinky out on a double; the asker seals last.
   */
  fromFriendId?: string | null;
  toFriendId?: string | null;
  pinkies?: string[];
}

export interface NewInvite {
  toId: string;
  ideaId: string;
  startsAt: number;
  place: string;
  note: string;
  /** A picked venue (src/domain/venues.ts). When set, the server writes the place from it. */
  venueId?: string;
  /** Ask as a double: my duo partner comes, and so does theirs. */
  double?: boolean;
}

export interface OnboardingInput {
  name: string;
  age: number;
  area: string;
  pronouns: string;
  tagline: string;
  vibes: string[];
  ideaIds: string[];
  contactKind: ContactKind;
  contactHandle: string;
  /** What the person agreed to on the last onboarding step (WP8). All four are needed. */
  consents?: ('adult' | 'terms' | 'privacy' | 'sensitive')[];
  /** An open city (src/domain/countries.ts). The server works out the country from it. */
  city?: string;
  /** Religion, community, languages and where I am from (D132), saved with the roots consent. Onboarding only. */
  roots?: MyRoots;
}

export interface MyContact {
  kind: ContactKind;
  handle: string;
  /** Proved by sending a code from it (D078). A new handle starts unproved. */
  verified?: boolean;
}

/** Someone I blocked, for the unblock list. Who blocked me is never known to the app. */
export interface BlockedPerson {
  profileId: string;
  name: string;
  blockedAt: number;
}

export type ReportReason = 'fake' | 'harassment' | 'inappropriate' | 'underage' | 'unsafe' | 'shared_contact' | 'other';

export interface NewReport {
  profileId: string;
  reason: ReportReason;
  detail: string;
  /** The invite it is about, if any. The server drops it unless the two of you share it. */
  inviteId?: string;
}

/**
 * How this person signs in. Anonymous until a phone number or an email address is linked; the id
 * never changes. Either one is enough to get back in on a new phone.
 */
export interface Account {
  phone: string | null;
  email: string | null;
  /** Whether the backend can text sign-in codes (an SMS provider is configured). */
  phoneAvailable: boolean;
  /** Whether the backend can email sign-in codes (a mail sender is configured). */
  emailAvailable: boolean;
  /** Mock only: the one code it accepts, so the screen can say so. */
  mockCode?: string;
}

/** Where a sign-in code goes. */
export type CodeKind = 'phone' | 'email';
/** `link` adds the address to the person signed in; `sign_in` gets back into an existing account. */
export type CodeMode = 'link' | 'sign_in';

/** A code to send from my own account to prove my handle (D078), and where to send it. */
export interface ContactCheck {
  code: string;
  kind: ContactKind;
  /** Pinkilock's WhatsApp number (digits) or Instagram username. */
  to: string;
  verified: boolean;
}
