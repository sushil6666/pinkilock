-- Roots (D132): religion, community, languages, home state and hometown, and what Discover does
-- with them. Everyone here lives in Bhubaneswar, so Discover shows only them.
--   R  Hindu, Brahmin, speaks Odia and Hindi, from Odisha
--   H  Hindu, Brahmin, speaks Odia, from Odisha
--   K  Hindu, community not said, speaks Tamil
--   M  Muslim, speaks Urdu and Hindi, from Telangana
--   N  no roots yet;  V  no profile
\set ON_ERROR_STOP on
\pset tuples_only on
\ir roots_cases.sql
grant select on roots_cases to authenticated;
\set r '00000000-0000-0000-0000-00000000f001'
\set h '00000000-0000-0000-0000-00000000f002'
\set k '00000000-0000-0000-0000-00000000f003'
\set m '00000000-0000-0000-0000-00000000f004'
\set n '00000000-0000-0000-0000-00000000f005'
\set v '00000000-0000-0000-0000-00000000f006'
insert into auth.users (id) values (:'r'), (:'h'), (:'k'), (:'m'), (:'n'), (:'v');
insert into public.profiles (id, name, age, area, city) values
  (:'r', 'Riya', 26, 'Saheed Nagar', 'Bhubaneswar'), (:'h', 'Hari', 27, 'Patia', 'Bhubaneswar'), (:'k', 'Kavya', 25, 'Jaydev Vihar', 'Bhubaneswar'),
  (:'m', 'Mehtab', 28, 'Nayapalli', 'Bhubaneswar'), (:'n', 'Neel', 24, 'Khandagiri', 'Bhubaneswar');

-- The lists and rules are the same as src/domain/roots.ts.
select t.ok((select items from roots_lists where kind = 'religions') = private.roots_religions(), 'the religions match the app');
select t.ok((select items from roots_lists where kind = 'states') = private.roots_states(), 'the home states match the app');
select t.ok((select items from roots_lists where kind = 'languages') = private.roots_languages(), 'the languages match the app');
select t.ok((select count(*) from roots_lists where kind = 'communities' and items <> private.roots_communities(religion)) = 0
  and (select count(*) from roots_lists where kind = 'communities') = cardinality(private.roots_religions()), 'every religion''s communities match the app');

set role authenticated;
select t.as_user(:'v');
select t.ok(t.sqlstate($$select save_roots('Hindu', null, '{}', null, null, 'any', 'any', 'any', true)$$) = 'PL002', 'a profile first (PL002)');
select t.as_user(:'n');
select t.ok((select count(*) from roots_cases c
             where coalesce(t.sqlstate(format('select save_roots(%L, %L, %L, %L, %L, %L, %L, %L, %L)', c.religion, c.community, c.languages, c.home_state,
                                                c.hometown, c.pref_religion, c.pref_community, c.pref_language, c.agree)), '') <> c.want) = 0,
  'save_roots agrees with src/domain/roots.ts on every shared case');
reset role;
delete from private.roots where user_id = :'n';
delete from private.actions where user_id = :'n';

set role authenticated;
select t.as_user(:'n');
select t.ok(my_roots() is null, 'nothing until I save');
select t.ok((select count(*) from discover(20)) >= 1, 'with the switch off, Discover works without roots');
reset role;
update private.config set value = 'true' where key = 'require_roots';
set role authenticated;
select t.as_user(:'n');
select t.ok(t.sqlstate('select count(*) from discover(20)') = 'PL256', 'with it on, religion first (PL256)');
reset role;
update private.config set value = 'false' where key = 'require_roots';

set role authenticated;
select t.as_user(:'r');
select t.ok((select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'any', 'any', 'any', true) ->> 'community') = 'Brahmin', 'R saves their roots');
select t.ok((select kind from my_consents() where kind = 'roots') = 'roots', 'saving them records the roots consent');
select t.ok((select export_my_data() -> 'roots' ->> 'hometown') = 'Cuttack', 'the data download has them');
select t.ok(t.fails('select * from private.roots') and t.fails(format($$update private.roots set religion = 'Jain' where user_id = %L$$, :'r')),
  'no client reads or writes the table');
select t.ok((select religion from profile_cards where id = :'r') = 'Hindu', 'R sees their own roots on their card');
select t.as_user(:'h');
select save_roots('Hindu', 'Brahmin', '{or}', 'Odisha', null, 'any', 'any', 'any', true);
select t.ok(not exists (select 1 from private.roots_card(:'r')), 'H, who has not been shown R, cannot read R''s roots');
select t.as_user(:'k');
select save_roots('Hindu', null, '{ta}', null, null, 'any', 'any', 'any', true);
select t.as_user(:'m');
select save_roots('Muslim', null, '{ur,hi}', 'Telangana', null, 'any', 'any', 'any', true);

-- Discover hands a card with its roots, never the preferences.
select t.ok((select d.religion || '/' || d.community || '/' || array_to_string(d.languages, ',') from discover(20) d where d.id = :'r') = 'Hindu/Brahmin/or,hi',
  'M sees R''s religion, community and languages on Discover');
select t.ok((select r.hometown from private.roots_card(:'r') r) = 'Cuttack', 'and, once shown, R''s card keeps them');
select t.ok((select d.community from discover(20) d where d.id = :'k') is null, 'K''s "Prefer not to say" shows no community');
select t.ok(not exists (select 1 from information_schema.columns where table_name = 'profile_cards' and column_name like 'pref%'), 'no card carries preferences');

-- "first": shared roots come first, after Boosts and Pink Gold.
select t.as_user(:'r');
select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'first', 'first', 'first', true);
select t.ok((select array_agg(id::text) from discover(20)) = array[:'h', :'k', :'m', :'n'],
  'R sees H (same religion, community, language, state) first, then K and M, and N (no roots) last');
-- "only", both ways.
select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'only', 'any', 'any', true);
select t.ok((select array_agg(id::text order by id) from discover(20)) = array[:'h', :'k'], 'religion "only": R sees only H and K');
select t.as_user(:'m');
select t.ok(not exists (select 1 from discover(20) where id = :'r'), 'and M no longer sees R either');
select t.as_user(:'r');
select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'any', 'only', 'any', true);
select t.ok((select array_agg(id::text) from discover(20)) = array[:'h'], 'community "only": R sees only H');
select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'any', 'any', 'only', true);
select t.ok((select array_agg(id::text order by id) from discover(20)) = array[:'h', :'m'], 'language "only": R sees H (Odia) and M (Hindi)');
select save_roots('Hindu', 'Brahmin', '{or,hi}', 'Odisha', 'Cuttack', 'any', 'any', 'any', true);
reset role;

-- A block hides the roots at once, even on a card already shown.
insert into public.blocks (blocker_id, blocked_id) values (:'r', :'m');
set role authenticated;
select t.as_user(:'m');
select t.ok(not exists (select 1 from private.roots_card(:'r')), 'after a block, M cannot read R''s roots');
reset role;
delete from public.blocks where blocker_id = :'r' and blocked_id = :'m';

-- Twenty saves a day at most.
insert into private.actions (user_id, kind) select :'k', 'save_roots' from generate_series(1, 20);
set role authenticated;
select t.as_user(:'k');
select t.ok(t.sqlstate($$select save_roots('Hindu', null, '{ta}', null, null, 'any', 'any', 'any', true)$$) = 'PL027', 'twenty changes a day (PL027)');
select t.ok(not has_function_privilege('anon', 'public.save_roots(text, text, text[], text, text, text, text, text, boolean)', 'execute')
  and not has_function_privilege('anon', 'public.my_roots()', 'execute'), 'signed out, nothing');
reset role;

delete from auth.users where id = :'r';
select t.ok(not exists (select 1 from private.roots where user_id = :'r'), 'deleting an account removes the roots');
