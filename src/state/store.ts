/**
 * Client state: a cache of what the backend returned, plus the little that is only about this
 * session. Every action is "call the backend, merge the rows it returned" (ARCHITECTURE.md
 * section 3). Nothing here knows whether the backend is the mock or Supabase.
 */
import { create } from 'zustand';
import type { Account, Invite, MyContact, NewInvite, NewReport, OnboardingInput, CodeKind, CodeMode, Profile } from '../domain/types';
import { stopPush } from '../lib/push';
import { backend, type Changes, type Notice, type Snapshot } from '../services';
import { fail } from '../domain/errors';
import { peopleOf } from '../domain/invites';
import { shown } from '../lib/report';
import { quiet } from '../lib/log';
import { claimKeptReferral } from '../lib/referral';
import { noteDevice } from '../lib/device';
import type { Wallet } from '../domain/wallet';
import type { MyRoots } from '../domain/roots';
import type { MyDesi } from '../domain/desi';

interface State {
  ready: boolean;
  bootError: string | null;
  me: Profile | null;
  myContact: MyContact | null;
  profiles: Profile[];
  invites: Invite[];
  passedIds: string[];
  /** My duo partner, or null (docs/build-plan.md F3). */
  duoId: string | null;
  /** My roots and Discover preferences (D132), or null before I add them. */
  myRoots: MyRoots | null;
  saveRoots(roots: MyRoots, agreed: boolean): Promise<void>;
  /** My desi vibe (D133), or null before I add it. */
  myDesi: MyDesi | null;
  saveDesi(desi: MyDesi): Promise<void>;
  notice: Notice | null;
  /** How I sign in (anonymous until a phone is linked). Loaded by the Me tab. */
  account: Account | null;
  /** My credits wallet (D104), once loaded; null before. The compose screen reads extra asks from it. */
  wallet: Wallet | null;
  setWallet(w: Wallet): void;
  loadWallet(): Promise<Wallet>;
  /** D117: payments are on. Off (the default, and on any error) the app shows no prices or Pay buttons. */
  paid: boolean;

  boot(): Promise<void>;
  completeOnboarding(input: OnboardingInput): Promise<void>;
  updateMe(patch: Partial<OnboardingInput>): Promise<void>;
  /** Read my contact again: whether a proof code has arrived (D078). */
  refreshContact(): Promise<void>;
  /** Ask for more people for Discover (opening Discover, a timer, a short queue). */
  refill(): Promise<void>;
  saveAvailability(windows: string[]): Promise<void>;
  pass(profileId: string): Promise<void>;
  restorePasses(): Promise<void>;
  joinDuo(token: string): Promise<void>;
  leaveDuo(): Promise<void>;
  sendInvite(input: NewInvite): Promise<Invite>;
  offerPinky(inviteId: string): Promise<void>;
  declineInvite(inviteId: string): Promise<void>;
  checkIn(inviteId: string, theirCode: string): Promise<void>;
  bail(inviteId: string): Promise<void>;
  block(profileId: string): Promise<void>;
  unblock(profileId: string): Promise<void>;
  report(input: NewReport): Promise<void>;
  deleteAccount(): Promise<void>;
  loadAccount(): Promise<Account>;
  sendCode(kind: CodeKind, address: string, mode: CodeMode): Promise<void>;
  verifyCode(kind: CodeKind, address: string, code: string, mode: CodeMode): Promise<void>;
  signOut(): Promise<void>;
  demoReset(): Promise<void>;
  demoBringForward(inviteId: string): Promise<void>;
  dismissNotice(): void;
}

function mergeById<T extends { id: string }>(current: T[], incoming: T[] | undefined): T[] {
  if (!incoming?.length) return current;
  const map = new Map(incoming.map((x) => [x.id, x]));
  const merged = current.map((x) => map.get(x.id) ?? x);
  const fresh = incoming.filter((x) => !current.some((c) => c.id === x.id));
  return [...fresh, ...merged];
}

function merge(s: State, c: Changes): Partial<State> {
  const goneProfiles = new Set(c.removed?.profiles ?? []);
  const goneInvites = new Set(c.removed?.invites ?? []);
  const profiles = mergeById(s.profiles, c.profiles).filter((p) => !goneProfiles.has(p.id));
  const invites = mergeById(s.invites, c.invites)
    .filter((i) => !goneInvites.has(i.id) && !peopleOf(i).some((p) => goneProfiles.has(p)));
  return {
    me: c.me ?? s.me,
    myContact: c.myContact ?? s.myContact,
    profiles,
    invites,
    passedIds: c.passedIds ?? s.passedIds,
    duoId: c.duoId !== undefined ? c.duoId : s.duoId,
    myRoots: c.myRoots ?? s.myRoots,
    myDesi: c.myDesi ?? s.myDesi,
  };
}

const fromSnapshot = (snap: Snapshot): Partial<State> => ({
  me: snap.me, myContact: snap.myContact, profiles: snap.profiles, invites: snap.invites, passedIds: snap.passedIds,
  duoId: snap.duoId ?? null,
  myRoots: snap.myRoots ?? null,
  myDesi: snap.myDesi ?? null,
});

let subscribed = false;

export const useStore = create<State>((set, get) => {
  const apply = async (work: Promise<Changes>) => {
    const changes = await work;
    set((s) => merge(s, changes));
    return changes;
  };

  return {
    ready: false,
    bootError: null,
    me: null,
    myContact: null,
    profiles: [],
    invites: [],
    passedIds: [],
    duoId: null,
    myRoots: null,
    myDesi: null,
    notice: null,
    account: null,
    wallet: null,
    paid: false,
    setWallet: (wallet) => set({ wallet }),
    async loadWallet() {
      const wallet = await backend.wallet();
      set({ wallet });
      return wallet;
    },

    async boot() {
      if (!subscribed) {
        subscribed = true;
        backend.subscribe((e) => set((s) => ({ ...merge(s, e.changes), notice: e.notice ?? s.notice })));
      }
      try {
        const snap = await backend.boot();
        set({ ...fromSnapshot(snap), ready: true, bootError: null });
        // Today counts for the wallet streak (D104). Never in the way of the app opening.
        if (snap.me) backend.walletVisit().then((wallet) => set({ wallet }), quiet('wallet.visit'));
        backend.switches().then((s) => set({ paid: s.paid }), quiet('switches'));
        // Which device this is, so a friend's sign-up counts once (D118).
        if (snap.me) void noteDevice(backend);
      } catch (e) {
        set({ ready: true, bootError: shown(e, '/boot', 'PC001') });
      }
    },

    async completeOnboarding(input) {
      set(fromSnapshot(await backend.completeOnboarding(input)));
      void noteDevice(backend);
      // A friend's invite link opened before the profile existed (D109).
      void claimKeptReferral(backend);
    },
    async saveDesi(desi) {
      await apply(backend.saveDesi(desi));
    },
    async saveRoots(roots, agreed) {
      await apply(backend.saveRoots(roots, agreed));
    },
    async saveAvailability(windows) {
      await apply(backend.saveAvailability(windows));
    },

    async refill() {
      if (!get().me) return;
      await apply(backend.moreProfiles());
    },

    async updateMe(patch) {
      await apply(backend.updateMe(patch));
    },
    async refreshContact() {
      const c = await backend.myContactStatus();
      if (c) set({ myContact: c });
    },
    async pass(profileId) {
      await apply(backend.pass(profileId));
    },
    async restorePasses() {
      await apply(backend.restorePasses());
    },
    async joinDuo(token) {
      await apply(backend.joinDuo(token));
    },
    async leaveDuo() {
      await apply(backend.leaveDuo());
    },
    async sendInvite(input) {
      const changes = await apply(backend.sendInvite(input));
      return changes.invites![0];
    },
    async offerPinky(inviteId) {
      await apply(backend.offerPinky(inviteId));
    },
    async declineInvite(inviteId) {
      await apply(backend.declineInvite(inviteId));
    },
    async checkIn(inviteId, theirCode) {
      await apply(backend.checkIn(inviteId, theirCode));
    },
    async bail(inviteId) {
      await apply(backend.bail(inviteId));
    },
    async block(profileId) {
      await apply(backend.block(profileId));
    },
    async unblock(profileId) {
      await apply(backend.unblock(profileId));
    },
    async report(input) {
      await apply(backend.report(input));
    },
    async deleteAccount() {
      const snap = await backend.deleteAccount();
      set({ ...fromSnapshot(snap), notice: null, account: null, wallet: null });
    },
    async loadAccount() {
      const account = await backend.account();
      set({ account });
      return account;
    },
    async sendCode(kind, address, mode) {
      await backend.sendCode(kind, address, mode);
    },
    async verifyCode(kind, address, code, mode) {
      const snap = await backend.verifyCode(kind, address, code, mode);
      set({ ...fromSnapshot(snap), notice: null, account: await backend.account() });
    },
    async signOut() {
      const acct = await backend.account();
      if (!acct.phone && !acct.email) fail('PA008');
      await stopPush();
      const snap = await backend.signOut();
      set({ ...fromSnapshot(snap), notice: null, account: null, wallet: null });
    },
    async demoReset() {
      set({ ...fromSnapshot(await backend.demoReset()), notice: null, wallet: null });
    },
    async demoBringForward(inviteId) {
      await apply(backend.demoBringForward(inviteId));
    },
    dismissNotice() {
      if (get().notice) set({ notice: null });
    },
  };
});

/** Everyone I can see, me included, by id. */
export function usePerson(id: string | undefined): Profile | undefined {
  return useStore((s) => (id && s.me?.id === id ? s.me : s.profiles.find((p) => p.id === id)));
}

export const useInvite = (id: string | undefined) => useStore((s) => s.invites.find((i) => i.id === id));
