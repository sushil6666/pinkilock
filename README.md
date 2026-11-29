# Pinkilock

A one-on-one pre-dating app built on a pinky promise. No swiping deck, no chat: you ask one person
to one tiny plan with a time on it, you both lock pinkies, you both show up. Android and iOS from
one Expo codebase.

- `ARCHITECTURE.md`: how the app, Supabase and the DuckDB worker fit together
- `DESIGN_SYSTEM.md`: colours, type, components and the exact spec of the lock gesture
- `OPERATIONS.md`: running it live: secrets, workflows, shipping changes, health checks, fixes
- `ROADMAP.md`: the phases, what each must prove, and what is next
- `docs/phase-2-checklist.md`: the steps left to finish Phase 2 (accounts and real phones)
- `docs/phase-3-checklist.md`: what Phase 3 needs from you (SMS provider, production project, phones)
- `docs/store-listing.md`: Play Store listing, ad text and screenshot captions (English and Hindi)
- `CLAUDE.md`: the project rules, for Claude Code sessions

## Run it on your phone (mock data, no accounts needed)

Needs Node 22.13 or newer (Expo SDK 58 and React Native 0.88 refuse older ones; on WSL,
`nvm install 22` is the quickest way) and the Expo Go app for SDK 58 on the phone (update it from
the store if it says the project is too new).

```bash
npm install
npx expo start          # scan the QR code with Expo Go (Android) or the Camera app (iOS)
```

On WSL, the phone cannot reach the laptop's dev server directly: use `npx expo start --tunnel`.
Push notifications do not work in Expo Go; they need a preview or development build (below).

With no keys set, the app runs on ten made-up people who answer by themselves. A good first pass:

1. Onboard (six short steps, ends with a hold to swear the promise). The second step asks your
   religion (needed), and, if you like, your community (from a list, or Prefer not to say) and the
   languages you speak, with their own consent (D132). Discover cards then show "Hindu · Brahmin ·
   Odisha" and a gold **You both speak Hindi** chip; **Roots and languages** on **Me** adds home state
   and hometown and the **On Discover** choices (Anyone, First or Only for religion, community and
   language). **Your desi vibe** on **Me** (D133) picks a tribe (Bong, Mallu, Gujju, Desi abroad...), up
   to six vibe stickers (food, festivals, home vibes) and six this-or-that pairs; cards then show the
   tribe pill, the stickers (shared ones in a gold ring), "Vibe match: 2" and, under More about,
   "3 of 4 same picks". Not sure what to pick? The **desi vibe quiz** there (D134) suggests stickers in
   five taps. Two people of the same tribe see a hello from home on each other's card, and during
   Christmas, Lohri, Pongal or Bihu two fans of it are "festival buddies" with a festival plan to ask to.
   The vibe step offers tags
   in five groups (Energy, Into, Wild and bold, Flirt style, Old school); pick up to three.
   The plan step lists every option with a one-line summary (the arrow opens what, where, cost and
   why); options local to your city come first, marked "Local to <city>".
2. **Asks**: open Aanya's boba run, tap **Lock it**, slide your pinky in. She seals it about two
   seconds later.
3. **Plans**: the plan with Ira starts in four minutes, so check-in is already open. Check in by
   typing Ira's code (the mock shows it, as if she read it out); Ira follows, and the reveal opens.
4. **Discover**: a card with something in common shows a spark (shared tags, shared ideas,
   opposites that attract). Send someone a vibe check. The one line has ready-made options in six tones
   (Chill, Bold, Flirty, Wild, Naughty, Old school). They answer in about seven seconds; then you seal.
   Nikhil always passes, so you can see that too.
   For an in-person plan, pick where to meet from the suggested public places (nearest to them first),
   or **Somewhere else** to type one.
5. On any locked plan: a first line and an optional dare (tap **Another** for a new one).
   **Can't make it** shows what a bail costs. **Me** has the reset, and **Change tags**.
6. Safety and accounts: on anyone's profile, **Block or report**. In **Me**, Account: add a phone
   number (the mock's code is always `123456`), see blocked people, download your data, or delete
   the account. After **Sign out**, "I already have an account" on the first screen gets you back.
7. **Me** also has Safety (emergency numbers for your country), Ask us (your data, your score, an appeal),
   and the draft Terms and Privacy policy you agreed to on the last onboarding step.
8. When something fails, the message has a reference under it (`PL033 · 7F3K2M9Q`). **Me**, Help,
   **Share diagnostics** collects recent ones with the build, and nothing private.
9. **Doubles**: in **Me**, My duo, tap **Make a duo with a friend**; Rhea joins a few seconds later.
   Cards marked "Has a duo" (Zoya, Aanya, Arjun and their friends) can then be asked out on a double:
   in the ask, pick **Double, with Rhea**. The other three put a pinky out together; you seal it. On the
   plan, check in with the code from either person on the other side, and the reveal opens for each.
10. **Self love**: in **Me**, tap the gold **Self love** card for today's kind line, a mood check-in
    with your week and streak, solo plans in your city, the gratitude jar and your boundaries. Only
    you see it. **Bounce back** (from there, or from an ask someone passed on) has a kind note, a
    3-day reset, a private journal, a pause from Discover, and help lines.
11. **Couple mode**: open a kept plan in **Plans** (Zoya's Sunset spot), answer **Yes** to both
    questions and **Send**: you both want round two. Tap **Start Couple mode**, then **Start with
    Zoya**; she says yes a few seconds later. Add ideas to your date list (she hearts them), add a
    birthday or a special day, and tick this week's challenge (she ticks it a few seconds after you).
    The card at the top of **Plans** leads back in. At the top, **Today** has a tip and a question: answer it, and
    Zoya's answer shows a few seconds later. Under the date list, **With friends** plans a double date
    (pick your duo in **Me** first) or opens **Bring a friend**.
    **How was today with Zoya? Check in** (also in **Self love**) opens the daily check-in: pick a mood,
    write what was good and what was not, and the mock's Saathi answers with a few ideas.
    Under it, **Expert tips for the two of you** opens Expert tips (also on **Me**): pick a topic, read the
    team's general tips and the **Watch out for** panel. No expert is listed in the mock, as on the server until
    the team checks one. **Join as an expert** opens the pitch and the form.
    **Your cosmic match with Zoya** (also **Cosmic match** on **Me**): type a birth date that fits your
    age, turn it on, and see your score with Zoya out of 36 and your numbers; the mock gives Zoya a
    made-up birthday.
12. **This week**: on **Plans**, under your next plan, three plan ideas that change every Monday, each with
    **Ask Zoya** (someone you kept a plan with who is up for it) or **Find someone**, and what is on in
    your city this fortnight (the mock makes two events from your city's places). **Plan it** opens an
    ask with the event's place picked.
    From 18 December to 1 January a festive pack sits above it (Christmas, then New Year), and Couple
    mode's **Today** shows a festive challenge.
13. **Your record**: on **Me**, under your Trust Score: weeks in a row with a kept plan (a Steady
    badge at 3), and in the mock a made-up "top X% of promise keepers" in your city and how the city
    did this month. Only you see it.
    Under **Notifications** on **Me**, **Gentle reminders** can be turned off (the mock never pushes).
14. **Spicy mode**: in **Me**, tap the pink **Spicy mode** card. Read the safety rules and the **Spicy
    terms**, agree, and pass the 5-question quiz (all five right; a miss shows what to read again,
    D107). Then tick 18+ and the rules, add a Discord username (or Telegram, or Signal) and pick boundaries; the mock account needs a
    phone or an email first (**Me**, sign-in, code `123456`). On the card (or a plan) of Aanya, Kabir, Ira,
    Zoya or Rhea (who have it on in the mock) you see their boundaries and **Yes, I'd like a
    call**; say yes, then unlock the match with credits (600, or 300 each; D105). Then **Set up a
    call**: pick a length and some times (the mock's person takes your first one). From five minutes
    before the start, **Join the call** opens an in-app voice call, audio only (D111; the mock's room
    is silent). After a call that counted, **Share my usernames** shows theirs (the mock's person
    always shares back).
    **Turn off** wipes it.
15. **Wallet** (D104): in **Me**, tap the gold **Wallet** card. The mock is Razorpay's test mode on the
    web: tap a pack and the credits arrive at once. Spend them on a boost or an extra open ask; open a
    locked plan to **Stake 50 credits** or to treat the other person to a coffee (the mock pretends
    there is a partner café). Rewards: keep a plan, rate it, open the app 7 days in a row. Live,
    top-ups stay off until the Razorpay keys are secrets (`OPERATIONS.md`, "Wallet").
16. **Talk to someone** (D108): in **Me**, tap **Talk to someone**. Chat with **Saathi**, the AI companion
    (always labelled AI, D112; pick the Warm or Flirty tone, D113; the mock answers from a few kind lines, and "I want to die" or similar shows
    the help lines and makes the chat free). Saathi costs 60 credits for up to 15 minutes, and 60 more to
    continue near the end (D114). **Talk to a real person**: say who you are and whom you
    would like to talk to, pick a length (or your free first call, D109: tap **Pretend a friend
    joined** to unlock it) and call a listener. The mock listener picks up and the timer runs; there
    is no sound in the mock. **Become a listener**: apply, fill in the KYC form (any valid-looking
    PAN and IFSC; the mock verifies you after 3 seconds), take calls, and "Priya" rings 6 seconds
    later. Live, each part stays off until its keys are set (`OPERATIONS.md`, "Talk mode").
17. **Pink Gold** (D115, D116): the paid membership. In the mock, Aanya, Meher and Tara are members:
    their Discover card and profile show a gold **Pink Gold** pill. In **Me**, tap **Pink Gold** to
    see the perks, buy a plan or Boosts (the mock is Razorpay's test mode on the website: paid at
    once, no money moves) and use a Boost. Once you are a member, your own Me shows the badge too.
    In **Asks**, someone who is not a member sees the next ask and "N more asks are waiting"; a
    member sees them all. In **Talk**, a member's first Saathi session each month says "free with
    Pink Gold" and costs no credits.
    Live, it is bought through the same Razorpay setup as the wallet (`OPERATIONS.md`, "Pink Gold").
18. **Payments paused** (D117): by default the mock, like the live app, takes no money. Pink Gold
    and the wallet show no prices or Pay buttons, Saathi has one free 15-minute chat a day, the Spicy
    unlock is free once a week, and paid listener calls and treats wait. To try the paid flows above,
    start the mock with `EXPO_PUBLIC_MOCK_PAID=1 npx expo start`. Live, the repository variable
    `PAID_FEATURES=on` and a Supabase deploy take payments again (`OPERATIONS.md`, "Paid features").
19. **Bring a friend** (D118): in **Me**, tap **Bring a friend**. Share your link, or a Doubles
    invite. In the mock, **Try it: a made-up friend joins** adds a friend who counts a few seconds
    later: you get 7 days of Pink Gold and a free Boost, and the fifth friend gives a free month.

## Run the backend locally (Docker)

```bash
npm run db:start                  # Supabase on your machine: Postgres, Auth, Realtime, Edge Functions
npx supabase status               # prints the local API URL and anon key
```

Put that URL and key in `.env` (copy `.env.example`) and `npx expo start` talks to the local
stack. `npm run db:reset` rebuilds the database from `supabase/migrations`, which is the only
place the schema lives. To change the schema, add a migration (`npx supabase migration new name`);
never edit one that has been applied.

## Go live

Everything is applied by GitHub Actions. Nothing is clicked in the Supabase dashboard.

**1. Create a Supabase project and an Expo account**, then add these in the GitHub repository
under Settings, Secrets and variables, Actions:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `SUPABASE_ACCESS_TOKEN` | A personal access token from supabase.com/dashboard/account/tokens |
| Secret | `SUPABASE_DB_PASSWORD` | The project's database password |
| Secret | `ANALYTICS_DB_PASSWORD` | A new password you make up, for the analytics worker's role |
| Secret | `EXPO_TOKEN` | expo.dev, Account settings, Access tokens |
| Secret | `EXPO_ACCESS_TOKEN` | Optional: only needed when "enhanced push security" is on for the Expo account; can be the same token as `EXPO_TOKEN` |
| Secret | `GOOGLE_SERVICES_JSON` | The contents of Firebase's `google-services.json` (Android push; see below) |
| Variable | `SUPABASE_PROJECT_REF` | The project ref (the id in the project URL) |
| Variable | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Project Settings, API: the anon / publishable key |
| Variable | `SUPABASE_POOLER_HOST` | Printed by the first deploy run, e.g. `aws-1-ap-south-1.pooler.supabase.com` |
| Secret | `TWILIO_VERIFY_ACCOUNT_SID`, `TWILIO_VERIFY_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` | Optional: phone sign-in (step 5). Until all three exist, phone sign-in stays off |
| Secret | `SMTP_PASSWORD` | Optional: email sign-in (step 5). Your mail sender's SMTP password or API key |
| Variable | `SMTP_HOST`, `SMTP_USER`, `SMTP_SENDER_EMAIL`, optional `SMTP_PORT` (default 465) | Optional: email sign-in. Until all four exist, email sign-in stays off |

The service role key is not needed anywhere and must not be added.

For a production project later, the same values with a `PROD_` prefix (step 6).

**2. Deploy the backend.** Run the **Supabase deploy** workflow (it also runs on every push to
`main` that touches `supabase/`). It turns on anonymous sign-ins, applies the migrations (schema,
RLS, the every-minute `sweep_invites` schedule, push), deploys the `push`, `review-line`, `contact-verify`, `photo` and `auth-code` Edge Functions (the last stays off until Meta is set up, see OPERATIONS.md), connects
Postgres to it with a fresh shared secret, sets the analytics role's password, and finishes by
running the live two-user test against the project.

**3. Build the app.** Run **EAS init** once and commit the project id it prints into `app.json`
(`expo.extra.eas.projectId`). Then run **EAS build** with the `preview` profile: it produces an
installable Android APK pointed at the project above, and puts the install link in the run summary.

| Profile | What it is | Backend |
| --- | --- | --- |
| `development` | Dev client; loads JavaScript from your laptop | Your own `.env` |
| `preview` | Installable APK for testers | `SUPABASE_PROJECT_REF` |
| `production` | Store bundle | `PROD_SUPABASE_PROJECT_REF` and `PROD_EXPO_PUBLIC_SUPABASE_ANON_KEY`; refuses to build until both exist |

**4. Android push needs Firebase** (iOS push needs an Apple developer account and is set up by
EAS when you first build for iOS). In the Firebase console create a project, add an Android app
with package `com.pinkilock.app`, and download `google-services.json`: its contents go in the
`GOOGLE_SERVICES_JSON` secret. Then, in Firebase, Project settings, Service accounts, generate a
private key and upload it on expo.dev under the project's Credentials, Android, FCM V1 service
account key. Without these the app builds and runs, and the Me tab shows that push is off.

**5. Sign-in codes: email (free) and phone (Twilio Verify).** People keep their account by adding
an email or a phone number; the app offers email first because it costs nothing to send.

*Email.* Supabase's built-in mailer only reaches the project's own team, a few emails an hour, so
the deploy leaves email sign-in off until you give it a sender. Resend's free tier (3,000 emails a
month) is plenty to start: verify a domain there, then set `SMTP_HOST` = `smtp.resend.com`,
`SMTP_USER` = `resend`, `SMTP_SENDER_EMAIL` = an address on that domain (variables) and
`SMTP_PASSWORD` = a Resend API key (secret), and run **Supabase deploy**. It switches email on and
installs the code-only templates in `supabase/templates`. Any SMTP sender works the same way.
Supabase caps a project at 30 emails an hour by default once your own sender is set; raise it in
the dashboard's Auth rate limits if sign-ins are refused for that.

*Phone.* In Twilio, create a Verify service, then add its Account
SID, Auth Token and Service SID as the three `TWILIO_VERIFY_*` secrets and run **Supabase deploy**:
it switches the project's phone provider on. Twilio Verify sends codes from its own pre-registered
templates, which is what Indian DLT rules require for OTP texts, so there is no sender ID or
template to register yourself.

**6. Production (when you are ready).** Create a second Supabase project, then add
`PROD_SUPABASE_PROJECT_REF`, `PROD_EXPO_PUBLIC_SUPABASE_ANON_KEY` (variables) and
`PROD_SUPABASE_DB_PASSWORD`, optionally `PROD_ANALYTICS_DB_PASSWORD` (secrets). Run **Supabase
deploy** with target `production` (only ever by hand; it refuses to run until those exist), set
`PROD_SUPABASE_POOLER_HOST` from its summary, then **EAS build** with profile `production`. In
Settings, Environments, `production`, you can require your own approval before each production
deploy.

The **Me** tab shows which backend is in use and whether push is on for this phone. A live
project starts empty: people appear in Discover as they onboard, so try it with two phones.

## Push notifications

Sent only by the server: a database trigger queues them, an Edge Function delivers them through
Expo. The app registers its device token and nothing else. You get one for a new ask, the other
person's pinky, the lock, check-in opening, and a bail or a no-show. See `ARCHITECTURE.md`
section 6.

## Analytics worker (DuckDB)

In the cloud it runs every 6 hours as the **Analytics worker** workflow, with the restricted
`pinkilock_analytics` role. If a run fails, an issue labelled `analytics-worker` is opened and
GitHub emails you; the next good run closes it. Trust badges in live mode read what it writes.

By hand:

```bash
pip install -r analytics/requirements.txt
export PINKILOCK_PG_DSN="postgresql://pinkilock_analytics.<ref>:<password>@<pooler host>:5432/postgres?sslmode=require"
python analytics/duckdb_pipeline.py --dry-run     # compute and print only
python analytics/duckdb_pipeline.py               # write trust_scores and analytics.* back
```

## Checks

```bash
npm run typecheck
npm run test:unit           # error catalogue matches the SQL, logger keeps no content, no silent failures
pip install pgserver duckdb && python tests/db/run.py   # migrations, RLS, functions, push outbox, pipeline, attacker suite (Python 3.12)
npm run test:live:local     # two users, then block, report, export, phone and delete, then the attacker suite, against `supabase start`
npm run audit:check         # no new high or critical advisory in what ships (security/audit-baseline.json)
npm run test:push:local     # the push chain with a stand-in for Expo (setup: top of tests/live/local_push.sh)
npm run test:app:local      # the real screens in two browser sessions, phone and desktop width, both ways round (npx playwright install chromium)
npm run test:live           # the same live tests against EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY
```

CI runs all but the last on every pull request and every push to `main`. The last runs against the real project after each deploy,
and on demand as the **Live two-user test** workflow.

## The web build

The same screens run in a browser; there is no second site.

```bash
EXPO_PUBLIC_BACKEND= npx expo export -p web --output-dir dist/web   # mock data, no keys
npx serve dist/web --single                                         # any server that answers every path with index.html
# then open /?lang=en-XA (every word accented and a third longer) or /?lang=ar-XB (right to left)
# or a real language: /?lang=hi, /?lang=ta, /?lang=ur (D102; all machine drafts until reviewed)
node scripts/make-icons.mjs                                         # redraw the icons and the share picture
node scripts/make-loops.mjs                                         # redraw the clay animations (needs ffmpeg)
```

It is one page, so whatever serves it must fall back to `index.html` for every path (a reload on
`/plans` must work). The globe button at the top of the first screen and on Me picks one of 23
languages (English and the 22 scheduled languages of India); a browser fetches only the current
language's Noto font. Each screen has its own page title, a visitor with no profile is led to
onboarding from any link, and an unknown address shows a not-found screen. It is the website:
**Web deploy** publishes it from `main` to Cloudflare Pages at pinkilock.com (`OPERATIONS.md`,
"The website"). `node scripts/check-web-bundle.mjs dist/web` checks a build for anything secret.

## Status

**Verified locally** (a full Supabase stack in Docker, and in CI): the migrations
apply cleanly and pg_cron runs the sweep; two separately signed-in users go through onboard, ask,
both pinkies, lock, check-in, reveal, bail and expiry using the app's own backend code; each
hears the other over Realtime; the reveal returns nothing before a kept invite; the same flow
works through the real screens in two browser sessions; a push travels from trigger to outbox to
Edge Function to a stand-in for Expo with nothing private in it; the analytics worker runs as its
restricted role.

**Verified against the real project** (Supabase `rwdqzjwocdlbppotadec`, 2026-11-16): the deploy
workflow applied all four migrations, turned on anonymous sign-ins, deployed the `push` function
and connected Postgres to it; the live two-user test then passed 6 of 6 there, including expiry
by the real pg_cron sweep and Realtime delivery both ways. An Android preview APK pointed at this
project was built on EAS and is installable.

**Phase 3, verified locally and in CI only** (on the `claude/project-thread-cm3xba` branch until it
merges): blocking hides two people from each other, every invite between them and the reveal,
through RLS, and ends live plans with no flake; reports are stored where no client can read them
and block too; data export; account deletion removes the person and keeps the log anonymised;
an email address or a phone number links to the anonymous user with the same id and history, and
signs back in on a new phone (email codes read back from the local stack's Mailpit; phone with its
test numbers). Through the real screens: block from a profile,
download data and delete the account from Me. None of it has run against the real project yet:
it deploys there when the branch merges; email sign-in needs a mail sender and phone sign-in the
Twilio secrets.

**Not verified:** a real push delivery (needs Firebase for Android, see Go live step 4), the
analytics worker's first cloud run (needs `ANALYTICS_DB_PASSWORD` and `SUPABASE_POOLER_HOST`), and
anything on a physical phone. That means a push actually arriving (the last
hop, Expo to APNs or FCM to the device), tapping one to open the right screen, the permission
prompt, haptics, safe areas, and 60fps on the lock gesture. iOS builds have not been attempted.

The icon and splash are placeholders drawn from the lock mark. The video room named in video
plans is not built.
