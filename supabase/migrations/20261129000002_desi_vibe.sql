-- Desi vibe (D133): finding your people by culture, beside Roots (D132). The same lists and rules
-- are in src/domain/desi.ts; tests/db/desi.sql checks the two agree.
--
--   * Vibe stickers: up to six picked ids (food, festivals, home vibes).
--   * Tribe: one picked id (Bong, Mallu, Gujju, Desi abroad...), or none.
--   * This or that: six answers, 'a', 'b' or null.
--   * pref_tribe: 'any' or 'first' ("My tribe first" on Discover). Private.
--   * All optional; nothing hides anyone. Discover orders by shared stickers (up to three) and a
--     shared tribe when asked, after Boosts, Pink Gold and Roots. Never a Trust Score or Cosmic match.
--   * No client reads private.desi; a card shows it through private.desi_card, with the same rule
--     as private.roots_card (my own, an invite we share, or a card Discover handed me today; never
--     across a block). It is in my data download.

create table private.desi (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stickers text[] not null default '{}',
  tribe text,
  picks text[] not null default array[null, null, null, null, null, null]::text[],
  pref_tribe text not null default 'any' check (pref_tribe in ('any', 'first')),
  updated_at timestamptz not null default now()
);
alter table private.desi enable row level security;
revoke all on private.desi from public, anon, authenticated, service_role;

alter table private.actions drop constraint actions_kind_check;
alter table private.actions add constraint actions_kind_check check (kind in ('pass', 'save_profile', 'save_roots', 'save_desi'));

-- The lists, as STICKERS and TRIBES in src/domain/desi.ts.
create or replace function private.desi_stickers()
returns text[] language sql immutable set search_path = '' as $$
  select array['biryani', 'chai', 'filter_coffee', 'momos', 'maach', 'sadhya', 'paratha', 'street_food', 'mango', 'mom_food',
    'diwali', 'pujo', 'onam', 'eid', 'christmas', 'ganpati', 'pongal', 'lohri', 'bihu', 'holi', 'kites', 'garba',
    'small_town', 'metro_kid', 'regional_cinema', 'old_songs', 'gully_cricket', 'mother_tongue', 'joint_family', 'desi_abroad'];
$$;

create or replace function private.desi_tribes()
returns text[] language sql immutable set search_path = '' as $$
  select array['bong', 'mallu', 'tamizh', 'telugu', 'kannadiga', 'gujju', 'marathi', 'punjabi', 'odia', 'bihari', 'up',
    'rajasthani', 'pahadi', 'dilli', 'bambaiyya', 'goan', 'assamese', 'north_east', 'kashmiri', 'desi_abroad'];
$$;
revoke all on function private.desi_stickers(), private.desi_tribes() from public, anon, authenticated;

-- How far up a's Discover b comes, after Roots (desiScore in src/domain/desi.ts).
create or replace function private.desi_score(a private.desi, b private.desi)
returns int language sql immutable set search_path = '' as $$
  select case when a.user_id is null or b.user_id is null then 0 else
    least((select count(*) from unnest(a.stickers) s where s = any (b.stickers)), 3)::int
    + case when a.pref_tribe = 'first' and a.tribe is not null and a.tribe = b.tribe then 2 else 0 end
  end;
$$;
revoke all on function private.desi_score(private.desi, private.desi) from public, anon, authenticated;

-- What a card shows, where the card may be shown (as private.roots_card). Never the preference.
create or replace function private.desi_card(p_person uuid)
returns table (stickers text[], tribe text, picks text[])
language sql stable security definer set search_path = '' as $$
  select d.stickers, d.tribe, d.picks
  from private.desi d
  where d.user_id = p_person
    and auth.uid() is not null
    and (p_person = auth.uid()
         or private.shares_invite(auth.uid(), p_person)
         or (not private.blocked_pair(auth.uid(), p_person)
             and exists (select 1 from private.discover_seen s where s.user_id = auth.uid() and s.card_id = p_person and s.at > now() - interval '1 day')));
$$;
revoke all on function private.desi_card(uuid) from public, anon;
grant execute on function private.desi_card(uuid) to authenticated;

-- The card: as in 20261129000001_roots.sql, plus the desi vibe at the end.
create or replace view public.profile_cards with (security_invoker = true) as
select p.id, p.name, p.age, p.city, p.area, p.pronouns, p.tagline, p.vibes, p.idea_ids, p.palette, p.glyph, p.photo_count, p.created_at,
       coalesce(t.score, 100) as trust_score,
       coalesce(t.kept, 0) as kept,
       coalesce(t.flaked, 0) as flaked,
       t.computed_at as trust_computed_at,
       t.median_answer_minutes,
       p.country,
       p.free_windows,
       vs.n as vouch_count,
       vs.top as vouch_phrases,
       private.has_duo(p.id) as has_duo,
       private.is_pink_gold(p.id) as pink_gold,
       rc.religion,
       rc.community,
       rc.languages,
       rc.home_state,
       rc.hometown,
       dc.stickers,
       dc.tribe,
       dc.picks
from public.profiles p
left join public.trust_scores t on t.profile_id = p.id
cross join lateral private.vouch_summary(p.id) vs
left join lateral private.roots_card(p.id) rc on true
left join lateral private.desi_card(p.id) dc on true;
revoke all on public.profile_cards from anon, authenticated;
grant select on public.profile_cards to authenticated;

create or replace function public.my_desi()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  d private.desi;
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  select * into d from private.desi where user_id = me;
  if d.user_id is null then return null; end if;
  return jsonb_build_object('stickers', to_jsonb(d.stickers), 'tribe', d.tribe, 'picks', to_jsonb(d.picks), 'pref_tribe', d.pref_tribe);
end $$;

create or replace function public.save_desi(p_stickers text[], p_tribe text, p_picks text[], p_pref_tribe text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  st text[] := coalesce(p_stickers, '{}');
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  if not exists (select 1 from profiles where id = me) then raise exception using errcode = 'PL002', message = 'Finish setting up first.'; end if;
  if cardinality(st) > 6 or (select count(distinct s) from unnest(st) s) <> cardinality(st)
     or exists (select 1 from unnest(st) s where s is null or not (s = any (private.desi_stickers()))) then
    raise exception using errcode = 'PL257', message = 'Pick up to six stickers from the list.';
  end if;
  if p_tribe is not null and not (p_tribe = any (private.desi_tribes())) then
    raise exception using errcode = 'PL258', message = 'Pick your tribe from the list, or none.';
  end if;
  if p_picks is null or cardinality(p_picks) <> 6 or exists (select 1 from unnest(p_picks) a where a is not null and a not in ('a', 'b')) then
    raise exception using errcode = 'PL259', message = 'Answer this or that with one side, or skip it.';
  end if;
  if coalesce(p_pref_tribe, '') not in ('any', 'first') then
    raise exception using errcode = 'PL260', message = 'That is not a tribe choice.';
  end if;
  if (select count(*) from private.actions where user_id = me and kind = 'save_desi' and at > now() - interval '1 day') >= 20 then
    raise exception using errcode = 'PL027', message = 'You have changed your profile a lot today. Try again tomorrow.';
  end if;
  insert into private.actions (user_id, kind) values (me, 'save_desi');
  insert into private.desi (user_id, stickers, tribe, picks, pref_tribe) values (me, st, p_tribe, p_picks, p_pref_tribe)
  on conflict (user_id) do update set stickers = excluded.stickers, tribe = excluded.tribe, picks = excluded.picks,
    pref_tribe = excluded.pref_tribe, updated_at = now();
  return public.my_desi();
end $$;

revoke all on function public.my_desi(), public.save_desi(text[], text, text[], text) from public, anon;
grant execute on function public.my_desi(), public.save_desi(text[], text, text[], text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Discover: as in 20261129000001_roots.sql, with shared desi vibes right after shared roots.
-- ---------------------------------------------------------------------------------------------
create or replace function public.discover(p_limit integer default 20)
returns setof profile_cards language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_city text;
  mine private.roots;
  my_desi private.desi;
  want int := least(greatest(coalesce(p_limit, 20), 1), 20);
  served int := 0;
  used int;
  card public.profile_cards;
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  select city into my_city from profiles where id = me;
  if not found then raise exception using errcode = 'PL002', message = 'Finish setting up first.'; end if;
  select * into mine from private.roots where user_id = me;
  select * into my_desi from private.desi where user_id = me;
  if mine.user_id is null and private.config_on('require_roots') then
    raise exception using errcode = 'PL256', message = 'Add your religion on Me first.';
  end if;
  select count(*) into used from private.discover_seen where user_id = me and at > now() - interval '1 day';

  for card in
    select c.* from profile_cards c
    left join private.roots o on o.user_id = c.id
    left join private.desi od on od.user_id = c.id
    where c.id <> me
      and c.city = my_city
      and not private.blocked_pair(me, c.id)
      and not exists (select 1 from passes p where p.profile_id = me and p.passed_id = c.id)
      and not exists (select 1 from invites i
                      where i.status in ('sent', 'half_locked', 'locked')
                        and ((i.from_id = me and i.to_id = c.id) or (i.from_id = c.id and i.to_id = me)))
      and (not private.config_on('require_linked') or private.is_linked(c.id))
      and not exists (select 1 from profiles s where s.id = c.id and s.suspended_at is not null)
      and not exists (select 1 from private.self_love z where z.user_id = c.id and z.paused_until > now())
      and private.roots_allow(mine, o) and private.roots_allow(o, mine)
    -- A boosted card (D104) first, then Pink Gold members (D115), then shared roots (D132), then a
    -- shared desi vibe (D133); each group in a fresh order every day, different for every person.
    order by exists (select 1 from private.wallets w where w.user_id = c.id and w.boost_until > now()) desc,
             private.is_pink_gold(c.id) desc,
             private.roots_score(mine, o) desc,
             private.desi_score(my_desi, od) desc,
             md5(me::text || c.id::text || current_date::text)
  loop
    if exists (select 1 from private.discover_seen s where s.user_id = me and s.card_id = card.id and s.at > now() - interval '1 day') then
      return query select * from profile_cards where id = card.id;
    elsif used < 200 then
      begin
        insert into private.discover_seen (user_id, card_id) values (me, card.id)
        on conflict (user_id, card_id) do update set at = now();
      exception when foreign_key_violation then
        continue;
      end;
      used := used + 1;
      return query select * from profile_cards where id = card.id;
    else
      continue;
    end if;
    served := served + 1;
    exit when served >= want;
  end loop;
end $$;
revoke all on function public.discover(int) from public, anon;
grant execute on function public.discover(int) to authenticated;

-- The data download has my desi vibe.
do $$ begin
  execute 'alter function public.export_my_data() rename to export_before_desi';
  execute 'alter function public.export_before_desi() set schema private';
end $$;
revoke all on function private.export_before_desi() from public, anon, authenticated;

create or replace function public.export_my_data()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return private.export_before_desi() || jsonb_build_object('desi_vibe', public.my_desi());
end $$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
