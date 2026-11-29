-- Desi vibe (D133): tribe, vibe stickers and this or that. Everyone here lives in Kochi, so
-- Discover shows only them.
--   A  Mallu, stickers sadhya/onam/chai;  B  Mallu, stickers sadhya/onam;  C  Bong, sticker chai;  D  nothing
\set ON_ERROR_STOP on
\pset tuples_only on
\ir desi_cases.sql
grant select on desi_cases to authenticated;
\set a '00000000-0000-0000-0000-00000000d351'
\set b '00000000-0000-0000-0000-00000000d352'
\set c '00000000-0000-0000-0000-00000000d353'
\set d '00000000-0000-0000-0000-00000000d354'
\set v '00000000-0000-0000-0000-00000000d355'
insert into auth.users (id) values (:'a'), (:'b'), (:'c'), (:'d'), (:'v');
insert into public.profiles (id, name, age, area, city) values
  (:'a', 'Anu', 25, 'Kakkanad', 'Kochi'), (:'b', 'Biju', 26, 'Edappally', 'Kochi'), (:'c', 'Chandni', 24, 'Vyttila', 'Kochi'), (:'d', 'Dino', 27, 'Kaloor', 'Kochi');

select t.ok((select items from desi_lists where kind = 'stickers') = private.desi_stickers(), 'the stickers match the app');
select t.ok((select items from desi_lists where kind = 'tribes') = private.desi_tribes(), 'the tribes match the app');

set role authenticated;
select t.as_user(:'v');
select t.ok(t.sqlstate($$select save_desi('{}', null, array[null,null,null,null,null,null]::text[], 'any')$$) = 'PL002', 'a profile first (PL002)');
select t.as_user(:'d');
select t.ok((select count(*) from desi_cases c
             where coalesce(t.sqlstate(format('select save_desi(%L, %L, %L, %L)', c.stickers, c.tribe, c.picks, c.pref_tribe)), '') <> c.want) = 0,
  'save_desi agrees with src/domain/desi.ts on every shared case');
reset role;
delete from private.desi where user_id = :'d';

set role authenticated;
select t.as_user(:'d');
select t.ok(my_desi() is null, 'nothing until I save');
select t.as_user(:'a');
select t.ok((select save_desi('{sadhya,onam,chai}', 'mallu', array['a','b',null,'a',null,'b'], 'any') ->> 'tribe') = 'mallu', 'A saves a vibe');
select t.ok(t.fails('select * from private.desi') and t.fails(format($$update private.desi set tribe = 'bong' where user_id = %L$$, :'a')),
  'no client reads or writes the table');
select t.ok((select export_my_data() -> 'desi_vibe' ->> 'tribe') = 'mallu', 'the data download has it');
select t.as_user(:'b');
select save_desi('{sadhya,onam}', 'mallu', array['a','a',null,null,null,null], 'any');
select t.ok(not exists (select 1 from private.desi_card(:'a')), 'B, not yet shown A, cannot read A''s vibe');
select t.as_user(:'c');
select save_desi('{chai}', 'bong', array[null,null,null,null,null,null]::text[], 'any');

-- Shared stickers come first; "My tribe first" adds the tribe.
select t.as_user(:'a');
select t.ok((select array_agg(id::text) from discover(20)) = array[:'b', :'c', :'d'], 'A sees B (two shared stickers), then C (one), then D');
select t.ok((select d.tribe || '/' || array_to_string(d.stickers, ',') from discover(20) d where d.id = :'b') = 'mallu/sadhya,onam', 'B''s card on Discover has the tribe and stickers');
select t.ok(not exists (select 1 from information_schema.columns where table_name = 'profile_cards' and column_name = 'pref_tribe'), 'no card carries the tribe choice');
reset role;
-- Nothing ever hides anyone: C, who shares no tribe, is still there with "My tribe first".
update private.desi set pref_tribe = 'first', stickers = '{}' where user_id = :'a';
set role authenticated;
select t.as_user(:'a');
select t.ok((select array_agg(id::text) from discover(20)) = array[:'b', :'c', :'d'] , 'with "My tribe first", B (Mallu) first, and C and D still there');
reset role;

insert into public.blocks (blocker_id, blocked_id) values (:'a', :'b');
set role authenticated;
select t.as_user(:'b');
select t.ok(not exists (select 1 from private.desi_card(:'a')), 'after a block, no vibe either way');
select t.ok(not has_function_privilege('anon', 'public.save_desi(text[], text, text[], text)', 'execute')
  and not has_function_privilege('anon', 'public.my_desi()', 'execute'), 'signed out, nothing');
reset role;
delete from auth.users where id = :'a';
select t.ok(not exists (select 1 from private.desi where user_id = :'a'), 'deleting an account removes the vibe');
