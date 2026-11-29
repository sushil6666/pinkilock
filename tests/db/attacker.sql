-- The attacker suite (docs/build-plan.md, WP0). Runs last, on its own people: X the attacker, Y
-- and Z ordinary users, and a crowd of 220. X is a signed-in user with a modified app: they call
-- tables and functions directly and ignore every rule the screens enforce.
--
-- Two kinds of line:
--   t.ok(...)   a defence that holds today. It failing means a change opened a hole.
--   t.gap(...)  a known hole from the plan's gap table, written as the defence that should hold.
--               It prints "gap Gn open". The day the defence holds, t.gap FAILS the run on
--               purpose: turn that line into t.ok in the same change that closed the gap.
\set ON_ERROR_STOP on
\pset tuples_only on
\set x '00000000-0000-0000-0000-0000000000e1'
\set y '00000000-0000-0000-0000-0000000000e2'
\set z '00000000-0000-0000-0000-0000000000e3'
\set crowd1 '00000000-0000-0000-0001-000000000001'

create or replace function t.sqlstate(stmt text) returns text language plpgsql as $$
begin
  execute stmt;
  return null;
exception when others then
  return sqlstate;
end $$;

create function t.gap(holds boolean, gap text, msg text) returns text language plpgsql as $$
begin
  if holds is true then
    raise exception 'GAP CLOSED: % (%). Good: now make this line a t.ok and update docs/build-plan.md.', gap, msg;
  end if;
  return 'gap ' || gap || ' open: ' || msg;
end $$;

insert into auth.users (id) values (:'x'), (:'y'), (:'z');
insert into auth.users (id) select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid from generate_series(1, 220) n;
insert into public.profiles (id, name, age, area) values (:'x', 'Xavier', 25, 'Bandra'), (:'y', 'Yami', 24, 'Khar'), (:'z', 'Zoya', 26, 'Juhu');
insert into public.profiles (id, name, age, area) select id, 'Crowd', 25, 'Area' from auth.users where id::text like '00000000-0000-0000-0001-%';
insert into public.profile_private (profile_id, contact_kind, contact_handle) values
  (:'x', 'Instagram', '@xavier'), (:'y', 'Instagram', '@yami.secret'), (:'z', 'Snapchat', 'zoya.secret');

-- ---------------------------------------------------------------------------------------------
-- 1. What the API roles hold, pinned. A migration that grants more fails here and must say so.
-- ---------------------------------------------------------------------------------------------

select t.ok((select string_agg(table_schema || '.' || table_name || ':' || privs, ' ' order by table_schema, table_name) from (
    select table_schema, table_name, string_agg(privilege_type, ',' order by privilege_type) as privs
    from information_schema.role_table_grants where grantee = 'authenticated' and table_schema not in ('t', 'storage') group by 1, 2) g)
  = 'public.areas:SELECT public.ask_lines:SELECT public.cities:SELECT public.contact_kinds:SELECT public.countries:SELECT public.duos:SELECT public.feed_nudges:SELECT public.ideas:SELECT public.invites:SELECT public.passes:SELECT public.profile_cards:SELECT '
    'public.profile_private:SELECT public.pronoun_options:SELECT public.treat_partners:SELECT public.trust_scores:SELECT public.venues:SELECT public.vibes:SELECT',
  'a signed-in user holds exactly these table rights and no others');
select t.ok(not exists (select 1 from information_schema.role_table_grants where grantee = 'anon' and table_schema <> 'storage'),
  'signed out, there is no right on any table in any schema');
-- G24 closed (D093): Realtime cannot check RLS on a row that is gone, so it would send a delete's id
-- to every subscriber. The feed sends no deletes; a phone hears of its own through feed_nudges.
select t.ok((select not pubdelete from pg_publication where pubname = 'supabase_realtime'),
  'G24 closed: the live feed sends no deletes, so no listener learns that a row of someone else''s went away');
-- Supabase grants the API roles every right on storage.objects and lets RLS decide, so in storage
-- the policies are what is pinned: one, reading a photo whose row the reader may read.
select t.ok((select string_agg(policyname || ':' || cmd || ':' || array_to_string(roles, ','), ' ' order by policyname)
    from pg_policies where schemaname = 'storage') = 'photos_read:SELECT:authenticated',
  'storage has one policy: a signed-in reader may read a photo file whose row they may read, and nobody may write');
select t.ok((select string_agg(column_name, ',' order by column_name) from information_schema.role_column_grants
    where grantee = 'authenticated' and table_name = 'photos') = 'created_at,id,kind,path,profile_id,status',
  'a signed-in user may read these photo columns, and write none');
select t.ok((select string_agg(n.nspname || '.' || p.proname, ' ' order by n.nspname, p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private', 'analytics') and has_function_privilege('authenticated', p.oid, 'execute'))
  = 'private.blocked_pair private.desi_card private.face_visible private.has_duo private.is_pink_gold private.on_invite private.revealed_to private.roots_card private.shares_invite private.vouch_summary public.add_self_note public.app_switches public.bail public.block_user public.check_in public.checkin_reminder public.checkin_save public.city_events public.cosmic_off public.cosmic_save public.couple_add_day public.couple_add_idea public.couple_answer public.couple_ask public.couple_challenge_done public.couple_end public.couple_idea public.couple_question public.couple_question_answer public.couple_remove_day public.create_duo_link public.create_vouch_link public.date_feedback public.decline_invite public.decline_treat public.delete_my_account public.discover public.do_reset_step public.duo_link_name public.expert_apply public.expert_tips_list public.export_my_data public.file_privacy_request public.give_consents public.join_duo public.leave_duo public.log_client_error public.log_event public.my_blocks public.my_checkin_code public.my_checkins public.my_city_standing public.my_consents public.my_contact_flags public.my_cosmic public.my_couple public.my_desi public.my_expert_application public.my_line_review public.my_moderation public.my_nudges public.my_referrals public.my_roots public.my_self_love public.my_spicy public.my_wallet public.note_device public.offer_pinky public.pass_profile public.pass_spicy_quiz public.pause_discover public.rate_date public.register_push_token public.remove_photo public.remove_self_note public.report_bad_contact public.report_expert public.report_user public.restore_passes public.save_availability public.save_desi public.save_mood public.save_profile public.save_roots public.save_spicy public.send_invite public.set_nudges public.spicy_call public.spicy_call_answer public.spicy_call_beat public.spicy_call_end public.spicy_call_move public.spicy_call_pick public.spicy_off public.spicy_pay public.spicy_share public.spicy_terms public.spicy_with public.spicy_yes public.start_contact_check public.start_reset public.talk_ai_pass public.talk_ai_session public.talk_answer public.talk_beat public.talk_block public.talk_call public.talk_claim_referral public.talk_end public.talk_listener_apply public.talk_listener_available public.talk_listeners public.talk_report public.talk_settings public.talk_state public.treat_options public.treat_plan public.unblock_user public.unregister_push_token public.vouch public.vouch_link_name public.wallet_boost public.wallet_extra_ask public.wallet_stake public.wallet_visit',
  'a signed-in user can call exactly these functions and no others');
select t.ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private', 'analytics') and has_function_privilege('anon', p.oid, 'execute')),
  'signed out, no function can be called');
select t.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  'every table in public has row-level security on');
-- A definer function without a fixed search_path can be tricked into running someone else's code.
select t.ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  'every security definer function fixes its search_path');

-- ---------------------------------------------------------------------------------------------
-- 2. X tries the tables directly.
-- ---------------------------------------------------------------------------------------------

set role authenticated;
select t.as_user(:'x');

select t.ok((select count(*) from profile_private) = 1, 'X reads one private row: their own');
select t.ok((select count(*) from profile_private where profile_id = :'y') = 0, 'X cannot read Y''s contact: no kept promise');
select t.ok(t.fails(format($$insert into profiles (id, name, age) values (%L, 'Ghost', 30)$$, gen_random_uuid())), 'X cannot create a profile for another id');
select t.ok(t.fails(format($$insert into profile_private values (%L, 'Instagram', '@planted')$$, :'crowd1')), 'X cannot plant a contact on someone else');
-- Checked again after reset role: nothing of Y's changed.
select t.ok(t.fails(format($$update profiles set name = 'Owned' where id = %L$$, :'y'))
  and t.fails(format($$update profile_private set contact_handle = '@owned' where profile_id = %L$$, :'y')), 'X cannot write Y''s profile or contact');
select t.ok(t.fails(format('delete from passes where profile_id = %L', :'y')), 'X cannot delete Y''s passes');

select t.ok(t.fails(format($$insert into invites (from_id, to_id, idea_id, starts_at, minutes, expires_at)
  values (%L, %L, 'boba_run', now() + interval '1 hour', 25, now() + interval '1 hour')$$, :'x', :'y')), 'X cannot insert an invite');
select t.ok(t.fails($$update invites set status = 'kept' returning 1/0$$), 'X cannot update invites');
select t.ok(t.fails('delete from invites'), 'X cannot delete invites');
select t.ok(t.fails('select count(*) from events') and t.fails($$insert into events (type) values ('kept')$$), 'X cannot read or write the event log');
select t.ok(t.fails(format($$insert into trust_scores (profile_id, score) values (%L, 100)$$, :'x'))
  and t.fails('update trust_scores set score = 100'), 'X cannot write a Trust Score');
select t.ok(t.fails('select count(*) from blocks') and t.fails('select count(*) from reports'), 'X cannot read blocks or reports');
select t.ok(t.fails('select count(*) from notifications') and t.fails('select count(*) from push_tokens'), 'X cannot read the push outbox or device tokens');
select t.ok(t.fails($$insert into ideas values ('x_idea', 'X', 'x', 10, 'irl', 'x')$$) and t.fails($$update ideas set title = 'X'$$), 'X cannot change the catalogue');
select t.ok(t.fails('select count(*) from analytics.metrics_daily'), 'X cannot read the analytics tables');
select t.ok(t.fails(format($$insert into passes (profile_id, passed_id) values (%L, %L)$$, :'y', :'z')), 'X cannot write a pass as someone else');
select t.ok(t.fails(format($$insert into passes (profile_id, passed_id) values (%L, %L)$$, :'x', :'z')) and t.fails('delete from passes'),
  'X cannot write or delete passes directly, even their own: only pass_profile and restore_passes');
select t.ok(t.fails('create table public.loot (x int)') and t.fails('create function public.loot() returns int language sql as ''select 1'''),
  'X cannot create tables or functions in public');

-- A face (D095) is shown to whoever is shown the card: X was never shown crowd1's.
reset role;
insert into public.photos (profile_id, path, bytes, kind, status) values (:'crowd1', :'crowd1' || '/face.jpg', 10, 'face', 'approved');
insert into storage.objects (bucket_id, name) values ('photos', :'crowd1' || '/face.jpg');
set role authenticated;
select t.as_user(:'x');
select t.ok(not exists (select 1 from photos where profile_id = :'crowd1') and not exists (select 1 from storage.objects where name like :'crowd1' || '/%'),
  'X cannot read the face of someone whose card X was never shown, nor its file');
select t.ok(t.fails(format($$insert into private.discover_seen (user_id, card_id) values (%L, %L)$$, :'x', :'crowd1'))
  and t.fails(format($$select add_photo(%L, 10, true, 'face')$$, :'x')),
  'X cannot pretend to have been shown a card, nor add a face without the photo function');
reset role;
delete from public.photos where path = :'crowd1' || '/face.jpg';
delete from storage.objects where name = :'crowd1' || '/face.jpg';
set role authenticated;
select t.as_user(:'x');

-- ---------------------------------------------------------------------------------------------
-- 3. X tries the functions that are not for the app.
-- ---------------------------------------------------------------------------------------------

select t.ok(t.fails('select sweep_invites()'), 'X cannot run the clock');
select t.ok(t.fails('select claim_notifications(10)'), 'X cannot claim the push outbox');
select t.ok(t.fails($$select set_push_config('https://evil.example', 'secret')$$), 'X cannot repoint the push function');
select t.ok(t.fails($$select private.set_config('network_check_token', repeat('x', 64))$$), 'X cannot set the network-check token');
select t.ok(t.fails('select private.network_check_skipped()'), 'X cannot probe the network-check token');
select t.ok(t.fails(format($$select queue_notification(%L, null, 'new_ask', 'Free prize', 'Tap here')$$, :'y')), 'X cannot queue a push to someone');
select t.ok(t.fails('select kick_push()'), 'X cannot trigger a push run');
select t.ok(t.fails(format($$select private.end_live_invites(%L, %L, 'x')$$, :'y', :'z')), 'X cannot end other people''s plans');
select t.ok(t.fails($$select log_event('kept')$$), 'X cannot log a kept promise');
select t.ok(t.fails($$select register_push_token('not-a-token', 'ios')$$), 'X cannot register a made-up device token');

-- ---------------------------------------------------------------------------------------------
-- 4. X tries to forge promise state.
-- ---------------------------------------------------------------------------------------------

select t.ok(t.fails(format($$select send_invite(%L, 'boba_run', now() + interval '1 hour', '', '')$$, :'x')), 'X cannot ask themselves');
select t.ok(t.fails(format($$select send_invite(%L, 'boba_run', now() - interval '1 hour', '', '')$$, :'y')), 'X cannot ask for a time that has passed');
select t.ok(t.fails(format($$select send_invite(%L, 'not_an_idea', now() + interval '1 hour', '', '')$$, :'y')), 'X cannot ask for an idea that does not exist');

-- Y and Z have an ask between them. X is not on it.
select t.as_user(:'y');
select (send_invite(:'z', 'boba_run', now() + interval '1 hour', '', '')).id as yz \gset
select t.as_user(:'x');
select t.ok((select count(*) from invites where id = :'yz') = 0, 'X cannot read an invite they are not on');
select t.ok(t.fails(format('select offer_pinky(%L)', :'yz')) and t.fails(format('select decline_invite(%L)', :'yz'))
  and t.fails(format('select t.check_in(%L)', :'yz')) and t.fails(format('select bail(%L)', :'yz')),
  'X cannot answer, decline, check in to or bail on an invite they are not on');

-- X asks Y. Y passes.
select (send_invite(:'y', 'boba_run', now() + interval '1 hour', '', '')).id as xy1 \gset
select t.ok(t.fails(format('select offer_pinky(%L)', :'xy1')), 'X, the sender, cannot put their pinky out first');
select t.as_user(:'y');
select decline_invite(:'xy1');
select t.as_user(:'x');
select t.ok(t.fails(format('select offer_pinky(%L)', :'xy1')), 'X cannot lock an invite that was declined');

-- G6 closed: X cannot ask Y again for 7 days after Y passed.
select t.ok(t.sqlstate(format($$select send_invite(%L, 'boba_run', now() + interval '1 hour', '', '')$$, :'y')) = 'PL026',
  'G6 closed: X cannot ask Y again the second Y has passed');

-- Y asks X instead. It locks. Locked is not kept: no reveal, and no check-in an hour early.
select t.as_user(:'y');
select (send_invite(:'x', 'boba_run', now() + interval '1 hour', '', '')).id as xy2 \gset
select t.as_user(:'x');
select offer_pinky(:'xy2');
select t.as_user(:'y');
select offer_pinky(:'xy2');
select t.as_user(:'x');
select t.ok((select status from invites where id = :'xy2') = 'locked', 'the plan between X and Y is locked');
select t.ok((select count(*) from profile_private where profile_id = :'y') = 0, 'a locked plan does not open the reveal');
select t.ok(t.fails(format('select t.check_in(%L)', :'xy2')), 'X cannot check in an hour early');
select bail(:'xy2');
select t.ok((select count(*) from profile_private where profile_id = :'y') = 0, 'a broken promise does not open the reveal');

-- ---------------------------------------------------------------------------------------------
-- 5. Known gaps, written as the defence that should hold (docs/build-plan.md, section 2).
-- ---------------------------------------------------------------------------------------------

-- G1, G2, G3, G21 are closed (supabase/migrations/20261117000009_profile_rules.sql): profiles are
-- written only through save_profile, which checks every field. tests/db/profile_rules.sql has
-- each rule; these are the attacker's versions.
select t.ok(t.fails(format($$update profiles set tagline = 'dm me on insta @xavier.real' where id = %L$$, :'x'))
  and t.fails($$select save_profile('Xavier', 25, 'Bandra West', '', 'dm me on insta @xavier.real', '{}', array['boba_run','chai_walk','meme_duel'])$$),
  'G1 closed: a profile line cannot carry a handle, by the table or by the function');
select t.ok(t.fails($$select save_profile('xavier.real_99', 25, 'Bandra West', '', '', '{}', array['boba_run','chai_walk','meme_duel'])$$),
  'G1 closed: a name cannot be a handle');
select t.ok(t.fails(format($$select send_invite(%L, 'boba_run', now() + interval '2 hours', 'wa.me/919876543210', '')$$, :'crowd1'))
  and t.fails(format($$select send_invite(%L, 'boba_run', now() + interval '2 hours', '', 'call me 98765 43210')$$, :'crowd1')),
  'G1 closed: an ask cannot carry a phone number in its note or a link in its place');
select t.ok(t.fails($$select save_profile('Xavier', 25, 'Bandra West', '', '', array_fill('any text at all'::text, array[50]), array['boba_run','chai_walk','meme_duel'])$$)
  and t.fails($$select save_profile('Xavier', 25, 'Bandra West', '', '', '{}', array['not_an_idea','boba_run','chai_walk'])$$)
  and t.fails($$select save_profile('Xavier', 25, repeat('a', 5000), repeat('b', 5000), '', '{}', array['boba_run','chai_walk','meme_duel'])$$),
  'G2 closed: tags and ideas come from the catalogues, and every field has a length limit');
select t.ok(t.fails(format($$update profiles set photo_count = 99, city = 'Anywhere', created_at = now() - interval '5 years' where id = %L$$, :'x')),
  'G3 closed: X cannot set their own photo count, city or join date');
select t.ok(t.fails(format($$update profile_private set photos = (select jsonb_agg(repeat('x', 1000)) from generate_series(1, 1000)) where profile_id = %L$$, :'x')),
  'G21 closed: the photos field cannot be written by a client');

-- G18: a pattern cannot see an invented code. With line review on ('human' or 'ai'), no line
-- reaches anyone before it is reviewed: tests/db/review.sql checks that. With review off (the
-- default until a reviewer exists), this one is stored and shown, so the gap stays marked.
select t.gap(t.fails($$select save_profile('Xavier', 25, 'Bandra West', '', 'shift each letter back by one: jotub tbn', '{}', array['boba_run','chai_walk','meme_duel'])$$), 'G18',
  'with line review off, a contact written in a made-up code is shown with no review');

-- G4 closed: with the link gate on, an account with no email or phone cannot ask or lock.
reset role;
update auth.users set is_anonymous = true where id = :'crowd1';
select private.set_config('require_linked', 'true');
set role authenticated;
select t.as_user(:'crowd1');
select t.ok(t.sqlstate(format($$select send_invite(%L, 'boba_run', now() + interval '2 hours', '', '')$$, :'y')) = 'PL068',
  'G4 closed: an anonymous account cannot send an ask while the gate is on');
reset role;
select private.set_config('require_linked', 'false');
update auth.users set is_anonymous = false where id = :'crowd1';
set role authenticated;
select t.as_user(:'x');

-- G5 closed: no account reads the whole user base. The tables return only people X shares an
-- invite with; discover() gives 20 a call and 200 different cards a day. X tries to page through
-- the 220-person crowd by passing on every card it is shown.
select t.ok((select count(*) from profiles) <= 3 and (select count(*) from trust_scores) <= 3,
  'G5 closed: X reads only people X shares an invite with, by any table');
create temp table x_seen (id uuid primary key);
grant all on x_seen to authenticated;
do $$
declare
  n int;
begin
  for round in 1..15 loop
    insert into x_seen select id from discover(50) on conflict do nothing;
    get diagnostics n = row_count;
    begin
      perform pass_profile(s.id) from x_seen s;
    exception when others then null; -- the pass limit stops this first; that is fine too
    end;
  end loop;
end $$;
select t.ok((select count(*) from x_seen) between 20 and 200, 'G5 closed: paging through discover() reaches at most 200 people a day (got ' || (select count(*) from x_seen) || ')');
select t.ok((select count(*) from discover(50)) <= 20, 'discover() returns at most 20 cards a call');

-- G6 closed: daily limits. A crowd member sends the asks, so that X's own count is left alone.
select t.as_user('00000000-0000-0000-0001-000000000002');
select t.ok((select count(*) filter (where not t.fails(format(
    $$select decline_invite((send_invite(%L, 'boba_run', now() + interval '2 hours', '', '')).id)$$, id))) = 10
  from (select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid as id from generate_series(3, 14) n) c),
  'G6 closed: no one can send more than 10 asks in a day');
select t.as_user(:'x');
select t.ok(t.sqlstate($$select log_event('app_open', jsonb_build_object('junk', repeat('x', 100000)))$$) = 'PL041',
  'G6 closed: the event log takes at most 1 kB from the app in one call');
select t.ok(t.sqlstate($$select pass_profile(('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid) from generate_series(1, 220) n$$) = 'PL028',
  'G6 closed: no one can pass on more than 200 people in a day');

-- G7 closed: checking in needs the other person's code, which only passes between two people who
-- are together. X tries without it.
select t.as_user(:'y');
select (send_invite(:'x', 'video_coffee', now() + interval '5 minutes', '', '')).id as xy3 \gset
select t.as_user(:'x');
select offer_pinky(:'xy3');
select t.as_user(:'y');
select offer_pinky(:'xy3');
select t.as_user(:'x');
select t.ok(t.sqlstate(format($$select check_in(%L, '0000')$$, :'xy3')) = 'PL038', 'G7 closed: X cannot check in before Y has even opened a code (PL038)');
select t.ok(t.fails(format('select check_in(%L)', :'xy3')), 'G7 closed: the old one-argument check-in is gone');
select t.as_user(:'y');
select t.ok(my_checkin_code(:'xy3') ~ '^[0-9]{4}$', 'Y opens their code');
select t.ok(t.fails('select count(*) from private.checkin_codes'), 'no one can read the codes table');
select t.as_user(:'x');
-- Guessing: five wrong codes lock X out, and a wrong code changes nothing.
reset role;
select code as y_code from private.checkin_codes where invite_id = :'xy3' and user_id = :'y' \gset
set role authenticated;
select t.as_user(:'x');
select t.ok(not (:'x' = any ((check_in(:'xy3', lpad(((:'y_code'::int + k) % 10000)::text, 4, '0'))).check_ins)), 'a wrong code does not check X in (try ' || k || ')')
  from generate_series(1, 5) k;
select t.ok(t.sqlstate(format($$select check_in(%L, %L)$$, :'xy3', :'y_code')) = 'PL037', 'G7 closed: after five wrong codes, even the right one waits five minutes (PL037)');
reset role;
update private.checkin_codes set locked_until = null where invite_id = :'xy3' and user_id = :'x';
set role authenticated;
select t.as_user(:'x');
select t.ok(:'x' = any ((check_in(:'xy3', :'y_code')).check_ins), 'with Y''s code, X checks in');
select t.as_user(:'y');
select t.check_in(:'xy3');
reset role;
select t.ok(not exists (select 1 from private.checkin_codes where invite_id = :'xy3'), 'the codes are deleted once the promise is kept');
set role authenticated;
select t.as_user(:'y');
select t.ok((select contact_handle from profile_private where profile_id = :'x') = '@xavier', 'after a kept promise Y reads X''s contact: the reveal, as designed');

-- A second kept promise between the same two, for G8 (checked after the pipeline runs).
select t.as_user(:'y');
select (send_invite(:'x', 'video_coffee', now() + interval '6 minutes', '', '')).id as xy4 \gset
select t.as_user(:'x');
select offer_pinky(:'xy4');
select t.as_user(:'y');
select offer_pinky(:'xy4');
select t.as_user(:'x');
select t.check_in(:'xy4');
select t.as_user(:'y');
select t.check_in(:'xy4');

-- ---------------------------------------------------------------------------------------------
-- 6. A block still holds against all of the above.
-- ---------------------------------------------------------------------------------------------

select t.as_user(:'z');
select block_user(:'x');
select t.as_user(:'x');
select t.ok((select count(*) from profile_cards where id = :'z') = 0 and (select count(*) from profiles where id = :'z') = 0,
  'after Z blocks X, X cannot read Z by any table');
select t.ok(t.fails(format($$select send_invite(%L, 'boba_run', now() + interval '1 hour', '', '')$$, :'z')), 'X cannot ask someone who blocked them');

reset role;
select t.ok((select name from public.profiles where id = :'y') = 'Yami'
  and (select contact_handle from public.profile_private where profile_id = :'y') = '@yami.secret',
  'nothing X wrote at Y''s rows landed');
select t.ok((select count(*) from public.invites where status = 'kept' and :'x' in (from_id, to_id)) = 2, 'X and Y have two kept promises between them');

-- Duos and doubles (F3; the full walk is tests/db/doubles.sql): X cannot forge a duo, read one, or
-- seat people on a double.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails(format($$insert into duos (person, partner) values (%L, %L)$$, :'x', :'y')), 'X cannot write a duo row');
select t.ok((select count(*) from duos) = 0, 'X reads no duo');
select t.ok(t.sqlstate(format($$select send_invite(%L, 'boba_run', now() + interval '2 hours', 'Bandra', '', null, true)$$, :'crowd1')) = 'PL092', 'X cannot ask a double without a duo (PL092)');
select t.ok(t.fails(format($$update invites set from_friend = %L where from_id = %L$$, :'y', :'x')), 'X cannot seat anyone on a plan directly');
reset role;

-- ---------------------------------------------------------------------------------------------
-- 7. Contact handles (D077, D078, D079): a flag only from someone the handle was shown to, once
--    per plan, never on a verified handle, and it counts only after 7 days; no one reads the flags;
--    only the server confirms a proof.
-- ---------------------------------------------------------------------------------------------

set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate(format('select report_bad_contact(%L, %L)', :'yz', :'z')) = 'PL100', 'X cannot flag Z''s handle from a plan X is not on (PL100)');
select t.ok(t.sqlstate(format('select report_bad_contact(%L, %L)', (select id from invites where status = 'kept' and :'x' in (from_id, to_id) limit 1), :'x')) = 'PL100',
  'X cannot flag their own handle (PL100)');
select t.ok(t.fails('select * from contact_reports') and t.fails($$insert into contact_reports values (gen_random_uuid(), auth.uid(), auth.uid(), '@x')$$),
  'X cannot read or write the flags');
select t.ok(t.fails($$select confirm_contact_code('Instagram', 'xavier', 'PINKY-000000')$$), 'X cannot confirm a proof code; only the server can');
select t.ok(t.fails(format($$update profile_private set contact_verified_at = now() where profile_id = %L$$, :'x')), 'X cannot mark their own handle verified');
select t.ok(t.fails('select * from private.contact_codes'), 'X cannot read anyone''s proof code');
select t.as_user(:'y');
select t.ok(t.sqlstate(format('select report_bad_contact(%L, %L)', :'xy2', :'x')) = 'PL100', 'Y cannot flag X from a plan that was broken (PL100)');
select report_bad_contact(id, :'x') from invites where status = 'kept' and :'x' in (from_id, to_id) and :'y' in (from_id, to_id);
select report_bad_contact(id, :'x') from invites where status = 'kept' and :'x' in (from_id, to_id) and :'y' in (from_id, to_id);
reset role;
select t.ok((select count(*) from public.contact_reports where owner_id = :'x') = 2
  and (select count(*) from public.events where type = 'bad_contact' and actor_id = :'x') = 0,
  'Y flags X once for each of their two kept plans, a second tap adds nothing, and nothing counts yet (D079)');
-- Kept and flagged a week ago is too late.
update public.invites set resolved_at = now() - interval '8 days' where status = 'kept' and :'x' in (from_id, to_id) and :'y' in (from_id, to_id);
set role authenticated;
select t.as_user(:'y');
select t.ok(t.sqlstate(format('select report_bad_contact(%L, %L)', (select id from invites where status = 'kept' and :'x' in (from_id, to_id) limit 1), :'x')) = 'PL100',
  'Y cannot flag X from a plan kept more than a week ago (PL100)');
select t.as_user(:'x');
select t.ok(my_contact_flags() = 2, 'X sees that their handle has two flags, and not who sent them');
reset role;
update public.invites set resolved_at = now() where status = 'kept' and :'x' in (from_id, to_id) and :'y' in (from_id, to_id);

-- D079: a verified handle cannot be flagged.
update public.profile_private set contact_verified_at = now() where profile_id = :'y';
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate(format('select report_bad_contact(%L, %L)', (select id from invites where status = 'kept' and :'x' in (from_id, to_id) limit 1), :'y')) = 'PL103',
  'X cannot flag Y''s handle once Y has verified it (PL103)');
reset role;
update public.profile_private set contact_verified_at = null where profile_id = :'y';
-- After 7 days the flags are settled: on a handle that never changed they count; on a handle the
-- owner changed they are cleared; from someone who flags more than half their dates they are ignored.
insert into public.contact_reports (invite_id, reporter_id, owner_id, handle, at) values
  (gen_random_uuid(), :'x', :'y', '@yami.old', now() - interval '8 days'),
  (gen_random_uuid(), :'crowd1', :'y', '@yami.secret', now() - interval '8 days'),
  (gen_random_uuid(), :'crowd1', :'y', '@yami.secret', now() - interval '8 days'),
  (gen_random_uuid(), :'crowd1', :'y', '@yami.secret', now() - interval '8 days');
update public.contact_reports set at = now() - interval '8 days' where owner_id = :'x';
select private.settle_contact_reports();
select t.ok((select count(*) from public.events where type = 'bad_contact' and actor_id = :'x') = 2
  and (select bool_and(outcome = 'counted') from public.contact_reports where owner_id = :'x'),
  'after 7 days, Y''s two flags on X''s unchanged, unverified handle count');
select t.ok((select outcome from public.contact_reports where owner_id = :'y' and reporter_id = :'x') = 'cleared',
  'a flag on a handle the owner has since changed is cleared');
select t.ok((select bool_and(outcome = 'ignored') from public.contact_reports where reporter_id = :'crowd1')
  and (select count(*) from public.events where type = 'bad_contact' and actor_id = :'y') = 0,
  'flags from someone who flags more than half of their dates are ignored, and Y''s record is clean');

-- WP9: a modified app cannot slip in an idea that is not offered where the person lives (PL104).
update public.ideas set countries = array['GB'] where id = 'two_truths';
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate($$select save_profile('Xavier', 25, 'Bandra West', '', '', '{}', array['boba_run','chai_walk','two_truths'])$$) = 'PL104',
  'X cannot pick an idea from another country''s list (PL104)');
reset role;
update public.ideas set countries = null where id = 'two_truths';
-- City ideas: the check is on the row itself, so it holds however save_profile is called. X keeps
-- the line X has, so the only thing wrong is the idea.
select coalesce((select r.text from private.line_reviews r where r.profile_id = :'x' and r.status in ('pending', 'held')), tagline, '') as x_line
  from profiles where id = :'x' \gset
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate(format($$select save_profile('Xavier', 25, 'Bandra West', '', %L, '{}', array['boba_run','chai_walk','hyd_irani_chai'])$$, :'x_line')) = 'PL104',
  'X cannot pick an idea local to another city (PL104)');
reset role;

-- The data download (format 4): Y's lists the two flags Y made on X's handle, by person and plan,
-- without X's handle; X's says nothing about who flagged it.
set role authenticated;
select t.as_user(:'y');
select export_my_data() as ey \gset
select t.ok(jsonb_array_length(:'ey'::jsonb -> 'contact_flags_made') = 2
  and (:'ey'::jsonb -> 'contact_flags_made' -> 0 ->> 'profile') = :'x'
  and not (:'ey'::jsonb -> 'contact_flags_made')::text ilike '%' || (select contact_handle from profile_private where profile_id = :'x') || '%',
  'Y''s export lists the flags Y made, and not X''s handle');
select t.as_user(:'x');
select export_my_data() as ex \gset
-- Y appears in X's export as the other person on their plans, never as a flagger.
select t.ok(not exists (select 1 from jsonb_array_elements(:'ex'::jsonb -> 'contact_flags_made') f where f ->> 'profile' = :'x')
  and not exists (select 1 from jsonb_object_keys(:'ex'::jsonb) k where k ilike '%flag%' and k <> 'contact_flags_made')
  and not exists (select 1 from jsonb_array_elements(:'ex'::jsonb -> 'events') e where e ->> 'type' = 'bad_contact'),
  'X''s export does not say who flagged X''s handle');
select t.ok((:'ex'::jsonb -> 'contact') ? 'verified_at' and split_part(:'ex'::jsonb ->> 'format', '-', 3)::int >= 4, 'the export says when the handle was verified');

-- D083: moving city. X cannot take an area from the old city along, cannot hop cities more than
-- once a week (so nobody looks through every city's people), and cannot reset the clock.
reset role;
-- X's name and line as they stand, so that only the area and the city change.
select name as x_name, area as x_area, coalesce((select r.text from private.line_reviews r where r.profile_id = p.id and r.status in ('pending', 'held')), tagline) as x_line
  from public.profiles p where id = :'x' \gset
set role authenticated;
select t.as_user(:'x');
\set move 'select save_profile(%L, 25, %L, '''', %L, ''{}'', array[''boba_run'',''chai_walk'',''meme_duel''], null, null, %L)'
select t.ok(t.sqlstate(format(:'move', :'x_name', :'x_area', :'x_line', 'Delhi NCR')) = 'PL095', 'X cannot carry a Mumbai area to Delhi NCR (PL095)');
select t.ok(t.sqlstate(format(:'move', :'x_name', 'Saket', :'x_line', 'Delhi NCR')) is null, 'X moves to Delhi NCR once, with an area there');
select t.ok(t.sqlstate(format(:'move', :'x_name', 'Koregaon Park', :'x_line', 'Pune')) = 'PL105', 'X cannot hop to another city in the same week (PL105)');
select t.ok(t.fails(format($$update profiles set city_changed_at = null, city = 'Pune' where id = %L$$, :'x')),
  'X cannot reset their own move clock or set their city directly');
reset role;

-- WP0b: push tickets are the push function's alone.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select count(*) from push_tickets') and t.fails($$insert into push_tickets (id, notification_id, token) values ('t', 1, 'x')$$),
  'X cannot read or write push tickets');
reset role;

-- D087: an area of one's own is a plain place name, never a way to reach someone, and the list of
-- named areas is the server's alone.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate(format(:'move', :'x_name', 'call 98765 43210', :'x_line', 'Delhi NCR')) = 'PL065'
  and t.sqlstate(format(:'move', :'x_name', 'xavier!!', :'x_line', 'Delhi NCR')) = 'PL106'
  and t.sqlstate(format(:'move', :'x_name', 'Gali 1234', :'x_line', 'Delhi NCR')) = 'PL106',
  'X cannot put a number or a handle on the card as an area of their own (PL065, PL106)');
select t.ok(t.fails('select * from private.area_requests') and t.fails($$insert into private.area_requests (city, name) values ('Delhi NCR', 'x')$$),
  'X cannot read or add to the named-area list');
reset role;


-- D101: Self love is the person's alone. X cannot read or write anyone's moods, notes, pause or reset.
set role authenticated;
select t.as_user(:'y');
select add_self_note('journal', 'y private journal line');
select t.as_user(:'x');
select t.ok(t.fails('select * from private.self_notes') and t.fails('select * from private.self_moods') and t.fails('select * from private.self_love')
  and t.fails(format($$insert into private.self_love (user_id, paused_until) values (%L, now() + interval '1 year')$$, :'y')),
  'X cannot read or write the Self love tables, or pause Y');
select t.ok(not (my_self_love()::text like '%y private journal line%'), 'X''s own Self love never carries Y''s notes');
select t.ok(not (export_my_data()::text like '%y private journal line%'), 'nor does X''s export');
reset role;

-- D121: city events are written by the team only. X can read what is on in X's city through the
-- function, and cannot read the table or add, change or switch off an event.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from public.city_events')
  and t.fails($$insert into public.city_events (id, city, title, place, starts_at, ends_at) values ('x_spam', 'Mumbai', 'Free money', 'Anywhere', now(), now() + interval '1 hour')$$)
  and t.fails($$update public.city_events set active = false$$), 'X cannot read, add or switch off city events');
select t.ok(t.sqlstate('select * from city_events()') is null, 'but can read what is on in their city');
-- D122: where I stand in my city is my own bucket. X's answer names nobody, and there is no table
-- of ranks to read.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate('select my_city_standing()') is null and not (my_city_standing()::text ~ '[0-9a-f]{8}-[0-9a-f]{4}'),
  'X reads only a bucket, never anyone''s id');
reset role;

-- D124: gentle reminders. X can flip only X's own switch, cannot read anyone's, and cannot queue a
-- push or run the reminder clock.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.nudge_prefs') and t.fails('select private.queue_nudges()')
  and t.fails(format($$insert into public.notifications (recipient_id, kind, title, body, nudge_key) values (%L, 'nudge_week', 'x', 'y', 'spam')$$, :'y')),
  'X cannot read reminder switches, queue a reminder for Y, or run the clock');
reset role;

-- D125: question of the day. X, in no couple with Y, cannot read or answer one, or read the answers.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate('select couple_question()') = 'PL221' and t.sqlstate($$select couple_question_answer('hi')$$) = 'PL221'
  and t.fails('select * from private.couple_answers') and t.fails(format('select private.couple_question_state(%L)', :'y')),
  'X cannot read or answer a question without a couple, or read anyone''s answers');
reset role;

-- D126: daily check-ins are mine alone. X cannot read anyone's, or play the Edge Function's part.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.rel_checkins') and t.fails(format('select checkin_ai_claim(%L)', :'y'))
  and t.fails(format('select checkin_ai_done(%L, %L, false)', :'y', 'x')) and t.fails('select private.queue_checkin_reminders()'),
  'X cannot read check-ins, claim or write Saathi''s part, or send reminders');
reset role;

-- D127: experts are listed by the team only. X cannot list a made-up expert, add tips, or read
-- anyone's reports or applications.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails($$insert into public.experts (name, kind, credential) values ('Guaranteed Guru', 'spiritual', 'none')$$)
  and t.fails('select * from public.expert_tips') and t.fails('select * from private.expert_reports')
  and t.fails('select * from private.expert_applications'),
  'X cannot list an expert, read the tables, or read reports and applications');
reset role;

-- D129: birth details are private. X cannot read them, or see a score with Y without a match.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.cosmic') and t.fails('select private.guna(1, 2)')
  and not exists (select 1 from jsonb_array_elements(my_cosmic() -> 'pairs') p where p ->> 'profile_id' = :'y'),
  'X cannot read birth details, call the scorer, or see a score with Y without a match');
reset role;

-- D120: Couple mode opens only after a match, and only the two of them see it. X cannot start it
-- with Y without one, write a couple by hand, or reach the helpers.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.sqlstate(format('select couple_ask(%L)', :'y')) in ('PL220', 'PL222'), 'X cannot start Couple mode with Y without a match');
select t.ok(t.fails('select * from private.couples') and t.fails('select * from private.couple_ideas') and t.fails('select * from private.couple_days')
  and t.fails('select * from private.couple_weeks')
  and t.fails(format($$insert into private.couples (a, b, status, since) values (%L, %L, 'on', now())$$, :'x', :'y')),
  'X cannot read or write the couple tables, or make a couple with Y by hand');
select t.ok(t.fails(format('select private.matched(%L, %L)', :'x', :'y')) and t.fails(format('select private.couple_state(%L)', :'y')),
  'X cannot call the couple helpers, or read Y''s couple');
reset role;

-- D103: Spicy is between two people who both turned it on, after a kept plan. X reads or writes none of Y's.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.spicy') and t.fails('select * from private.spicy_yes')
  and t.fails(format($$insert into private.spicy (user_id, discord, adult_at, rules_at) values (%L, 'planted', now(), now())$$, :'y')),
  'X cannot read or write the Spicy tables, or turn Spicy on for Y');
select t.ok(t.sqlstate($$select save_spicy(true, true, '98765 43210', '', '', '{}')$$) in ('PL123', 'PL128', 'PL154'), 'X cannot store a phone number as a username');
-- D107: X cannot turn Spicy on without passing the quiz, pass it with wrong answers or for old
-- terms, write the pass by hand, or give one through give_consents.
select t.ok(t.sqlstate($$select pass_spicy_quiz(1, true, array['a', 'a', 'a', 'a', 'a'])$$) is null
  and not (select spicy_terms() ->> 'passed')::boolean, 'X cannot pass the quiz with wrong answers');
select t.ok(t.sqlstate($$select pass_spicy_quiz(0, true, array['b', 'c', 'a', 'b', 'c'])$$) = 'PL155'
  and t.sqlstate($$select pass_spicy_quiz(1, false, array['b', 'c', 'a', 'b', 'c'])$$) = 'PL156'
  and t.sqlstate($$select pass_spicy_quiz(1, true, array['b', 'c', 'a', 'b', 'c', 'a'])$$) = 'PL157', 'X cannot pass for old terms, without the yes, or with extra answers');
select t.ok(t.fails(format($$insert into public.consents (user_id, kind, version) values (%L, 'spicy', 'spicy-1')$$, :'x'))
  and t.sqlstate($$select give_consents(array['spicy'])$$) = 'PL079'
  and t.fails('select private.spicy_passed(auth.uid())') and t.fails('select private.spicy_quiz_key()'),
  'X cannot write a pass by hand, give one as a consent, or read the answer key');
select t.ok(t.sqlstate(format('select spicy_yes(%L, true)', gen_random_uuid())) = 'PL130', 'X cannot say yes on a plan that is not X''s');
reset role;

-- D117: payments paused (the switch is off by default). X cannot turn payments on, reach the
-- functions as they were before the pause, give themselves Pink Gold or Boosts, or pay for anything.
set role authenticated;
select t.as_user(:'x');
select t.ok(app_switches() = '{"paid": false}'::jsonb, 'payments are paused until the deploy turns them on');
select t.ok(t.fails($$select private.set_config('paid', 'true')$$) and t.fails($$update private.config set value = 'true' where key = 'paid'$$)
  and t.fails('select private.paid_on()'), 'X cannot turn payments on, or read the switch except through app_switches');
select t.ok(t.fails(format($$select private.wallet_open_order_before_pause(%L, 'g1', 'order_attack0')$$, :'x'))
  and t.fails(format($$select private.treat_plan_before_pause(%L, 'any', 'coffee')$$, gen_random_uuid()))
  and t.fails(format('select private.talk_call_before_pause(%L, 10, false)', :'y'))
  and t.fails(format($$select private.spicy_pay_before_pause(%L, 'full')$$, :'y'))
  and t.fails('select private.talk_ai_session_before_pause(null)'), 'X cannot call the paid paths around the switch');
select t.ok(t.fails(format('select private.pink_gold_gift(%L, 30)', :'x')) and t.fails(format($$select private.boost_gift(%L, 6, 'me')$$, :'x'))
  and t.fails('select * from private.saathi_free_days'), 'X cannot give themselves Pink Gold days or Boosts, or read the free Saathi days');
select t.ok(t.sqlstate(format($$select treat_plan(%L, 'any', 'coffee')$$, gen_random_uuid())) = 'PL188'
  and t.sqlstate(format('select talk_call(%L, 10, false)', :'y')) = 'PL188', 'while paused, X cannot treat a plan or pay for a listener call');
reset role;
-- The rest of this suite, and the files after it, check the paid paths: payments on until tests/db/paid_pause.sql.
select private.set_config('paid', 'true');

-- D104, D105: the wallet. X cannot credit themselves, read anyone's wallet, stake or treat a plan
-- that is not X's, pay a Spicy unlock that is not open, or call what only the Edge Function may.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.wallets') and t.fails('select * from private.wallet_ledger') and t.fails('select * from private.wallet_orders')
  and t.fails('select * from private.spicy_unlocks')
  and t.fails(format($$insert into private.wallets (user_id, paid) values (%L, 2000)$$, :'x')), 'X cannot read or write any wallet table');
select t.ok(t.fails(format($$select wallet_open_order(%L, 'p49', 'order_attack1')$$, :'x')) and t.fails($$select wallet_paid('order_attack1', 'pay_1', 4900)$$)
  and t.fails($$select wallet_refunded('pay_1')$$) and t.fails($$select redeem_treat('any', 'ABCDEFGH')$$), 'X cannot open, pay or refund an order, or use a voucher');
select t.ok(t.sqlstate(format('select wallet_stake(%L)', gen_random_uuid())) = 'PL135' and t.sqlstate(format($$select treat_plan(%L, 'any', 'coffee')$$, gen_random_uuid())) = 'PL140',
  'X cannot stake or treat a plan that is not X''s');
select t.ok(t.sqlstate(format($$select spicy_pay(%L, 'full')$$, :'y')) = 'PL130', 'X cannot pay to see Y''s usernames when Spicy is not open between them');
select t.ok((my_wallet() ->> 'paid')::int = 0 and t.sqlstate('select wallet_boost()') = 'PL185', 'X has no bought credits or Boosts, and none appear');
reset role;

-- D106: Spicy call times. X cannot read the calls or the timer, check in for a call that is not
-- X's, settle one, answer for someone else, or run the sweep.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.spicy_calls') and t.fails('select * from private.spicy_call_minutes')
  and t.fails(format($$insert into private.spicy_call_minutes (call_id, user_id, minute) values (gen_random_uuid(), %L, now())$$, :'x')), 'X cannot read or write the calls or the timer');
select t.ok(t.sqlstate(format('select spicy_call_beat(%L)', :'y')) = 'PL130' and t.sqlstate(format($$select spicy_call_answer(%L, 'they_missed')$$, :'y')) = 'PL130'
  and t.sqlstate(format('select spicy_call_end(%L, true)', :'y')) = 'PL130' and t.sqlstate(format('select spicy_call_move(%L, true)', :'y')) = 'PL130',
  'X cannot check in, answer, end or move a call with Y when Spicy is not open between them');
select t.ok((spicy_call(:'y') ->> 'status') = 'none', 'and X sees no call with Y');
select t.ok(t.fails($$select private.call_settle(gen_random_uuid(), 'no_show', 'a')$$) and t.fails('select private.call_sweep()')
  and t.fails($$select private.call_state(gen_random_uuid(), gen_random_uuid())$$), 'X cannot settle a call, run the sweep or read another''s call state');
reset role;

-- D108, D109: Talk mode. X cannot read any Talk table, charge or flag an AI chat, make a voice room,
-- mark themselves KYC-checked or verified, take a payout, answer or end a call that is not X's, or
-- claim their own referral link.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.talk_calls') and t.fails('select * from private.talk_listeners') and t.fails('select * from private.talk_payouts')
  and t.fails('select * from private.talk_reports') and t.fails('select * from private.talk_ai_chats') and t.fails('select * from private.talk_referrals')
  and t.fails(format($$insert into private.talk_listeners (user_id, status, first_name, sex, accepts, topics, code_version) values (%L, 'verified', 'Xav', 'man', 'anyone', array['work'], 1)$$, :'x')),
  'X cannot read or write any Talk table');
select t.ok(t.fails(format($$select talk_ai_turn(%L, null, 'hi')$$, :'y')) and t.fails(format('select talk_ai_flag(%L, null)', :'x'))
  and t.fails(format('select talk_voice_room(%L, gen_random_uuid())', :'x')) and t.fails(format('select talk_kyc_start(%L)', :'x'))
  and t.fails(format($$select talk_kyc_done(%L, 'acc_ATTACK12345', '0000')$$, :'x')) and t.fails(format($$select talk_listener_decide(%L, 'verified')$$, :'x'))
  and t.fails('select * from talk_payouts_claim(100)') and t.fails($$select talk_payout_done(gen_random_uuid(), 'trf_1')$$),
  'X cannot charge someone''s AI chat, make a voice room, verify themselves or touch a payout');
select t.ok(t.sqlstate(format('select talk_answer(%L, true)', gen_random_uuid())) = 'PL170' and t.sqlstate(format('select talk_end(%L)', gen_random_uuid())) = 'PL170'
  and t.sqlstate(format($$select talk_report(%L, 'abuse')$$, gen_random_uuid())) = 'PL170' and t.sqlstate(format('select talk_beat(%L)', gen_random_uuid())) = 'PL170',
  'X cannot answer, end, check in on or report a call that is not X''s');
select t.ok(t.sqlstate(format('select talk_claim_referral(%L)', (talk_state() ->> 'referral_code'))) = 'PL172' and t.sqlstate('select talk_listener_available(true)') = 'PL169'
  and t.sqlstate(format('select talk_call(%L, 10, true)', :'y')) = 'PL158', 'X cannot use their own link, take calls unverified, or ring someone who is not a listener');
reset role;

-- D111: Spicy calls in the app. X cannot ask for a voice room, report a join or a leave, read the
-- voice sessions or the shares, or share usernames with someone Spicy is not open with.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails(format('select spicy_voice_room(%L, %L)', :'x', :'y')) and t.fails(format($$select spicy_voice_event('spicy_' || gen_random_uuid(), %L, 'participant_joined', now())$$, :'x')),
  'X cannot get a voice room or invent minutes on a call');
select t.ok(t.fails('select * from private.spicy_call_voice') and t.fails('select * from private.spicy_shares')
  and t.fails(format($$insert into private.spicy_shares (user_id, other_id) values (%L, %L)$$, :'x', :'y')), 'X cannot read or write the voice sessions or the shares');
select t.ok(t.sqlstate(format('select spicy_share(%L, true)', :'y')) = 'PL130', 'X cannot share usernames with Y when Spicy is not open between them');
reset role;

-- D115: Pink Gold. X cannot read who is a member, make themselves one, or end someone else's.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.pink_gold') and t.fails(format('insert into private.pink_gold (user_id) values (%L)', :'x'))
  and t.fails(format('select private.pink_gold_grant(%L)', :'x')) and t.fails(format('select private.pink_gold_end(%L)', :'y')),
  'X cannot read or write Pink Gold, or grant or end it');
select t.ok((select pink_gold from profile_cards where id = :'x') = false, 'and X''s card still says not Pink Gold');
reset role;

-- D118: Bring a friend. X cannot read devices or rewards, give themselves a reward, or note a
-- device for someone else; a friend counts only by the server's own check.
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.devices') and t.fails('select * from private.referral_rewards')
  and t.fails(format($$insert into private.devices (user_id, device) values (%L, 'yyyyyyyyyyyyyyyyyyyy')$$, :'y'))
  and t.fails(format('insert into private.referral_rewards (friend, referrer, nth) values (%L, %L, 1)', :'y', :'x'))
  and t.fails(format('insert into private.talk_referrals (friend, referrer) values (%L, %L)', :'y', :'x'))
  and t.fails(format('select private.referral_settle(%L)', :'y')) and t.fails('select private.referral_sweep()')
  and t.fails(format('select private.pink_gold_gift(%L, 7)', :'x')) and t.fails(format($$select private.boost_gift(%L, 1, 'x')$$, :'x')),
  'X cannot read devices or rewards, make a friend, or give themselves Pink Gold days or Boosts');
select t.ok(t.sqlstate($$select note_device('x; drop table')$$) = 'PL192' and (my_referrals() ->> 'counted')::int = 0,
  'X cannot note a device id that is not one, and has no friends who count');
reset role;

-- D132: Roots. X cannot read anyone's religion, community or Discover preferences except where
-- X may see the card, cannot type a community or a gotra, and cannot save without the consent.
insert into private.roots (user_id, religion, community, languages, pref_religion) values (:'z', 'Jain', 'Oswal', '{gu}', 'only')
on conflict (user_id) do nothing;
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.roots') and t.fails(format($$insert into private.roots (user_id, religion) values (%L, 'Hindu')$$, :'y'))
  and t.fails('select private.roots_allow(null, null)') and t.fails('select private.roots_score(null, null)'),
  'X cannot read or write roots, or run the matching rules');
reset role;
delete from private.discover_seen where user_id = :'x' and card_id = :'z';
set role authenticated;
select t.as_user(:'x');
select t.ok(not exists (select 1 from private.roots_card(:'z')) and (select religion from profile_cards where id = :'z') is null,
  'X cannot read Z''s roots before Discover hands X Z''s card');
select t.ok(t.sqlstate($$select save_roots('Hindu', 'Brahmin', '{hi}', null, null, 'any', 'any', 'any', false)$$) = 'PL254'
  and t.sqlstate($$select save_roots('Hindu', 'Brahmin gotra Kashyap', '{hi}', null, null, 'any', 'any', 'any', true)$$) = 'PL250'
  and t.sqlstate($$select save_roots('Hindu', null, '{hi}', null, 'call me 98765', 'any', 'any', 'any', true)$$) = 'PL253',
  'X cannot save without the consent, type a community, or put a number in the hometown');
reset role;

-- D133: Desi vibe. X cannot read anyone's tribe, stickers or picks except on a card X may see,
-- cannot write the table, and cannot save a caste as a sticker or a tribe.
insert into private.desi (user_id, stickers, tribe) values (:'z', '{chai}', 'gujju') on conflict (user_id) do nothing;
reset role;
delete from private.discover_seen where user_id = :'x' and card_id = :'z';
set role authenticated;
select t.as_user(:'x');
select t.ok(t.fails('select * from private.desi') and t.fails(format($$insert into private.desi (user_id) values (%L)$$, :'y'))
  and t.fails('select private.desi_score(null, null)'), 'X cannot read or write desi vibes, or run the scorer');
select t.ok(not exists (select 1 from private.desi_card(:'z')) and (select tribe from profile_cards where id = :'z') is null,
  'X cannot read Z''s vibe before Discover hands X Z''s card');
select t.ok(t.sqlstate($$select save_desi('{brahmin}', null, array[null,null,null,null,null,null]::text[], 'any')$$) = 'PL257'
  and t.sqlstate($$select save_desi('{}', 'brahmin', array[null,null,null,null,null,null]::text[], 'any')$$) = 'PL258',
  'X cannot save a caste as a sticker or a tribe');
reset role;
