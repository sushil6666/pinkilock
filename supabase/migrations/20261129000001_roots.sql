-- Roots (D132): religion, community, languages and where I am from, and what Discover does with them.
-- The same lists and rules are in src/domain/roots.ts; tests/db/roots.sql checks the two agree.
--
--   * Religion is required to use Discover (behind the `require_roots` switch, off until the app
--     version that asks for it is out, so older installs are not locked out; PENDING section 16).
--   * Community is optional: a pick from that religion's list, 'Other', or null for "Prefer not to
--     say". Never typed, never a sub-caste or gotra, never part of Cosmic match (D129).
--   * Languages: up to five of the app's 23 language tags. Home state: a pick. Hometown: a place
--     name (private.custom_area_ok, as an own area).
--   * Preferences: any, first (shared ones come first) or only (only people who share it, both
--     ways). A shared home state always lifts a card a little. Never in a Trust Score.
--   * Religion and community are sensitive personal data (DPDP Act): saving them records the
--     `roots` consent, and they are in my data download. No client reads private.roots; a card
--     shows them only where the card itself may be shown (private.roots_card).

create table private.roots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  religion text not null,
  community text,
  languages text[] not null default '{}',
  home_state text,
  hometown text,
  pref_religion text not null default 'any' check (pref_religion in ('any', 'first', 'only')),
  pref_community text not null default 'any' check (pref_community in ('any', 'first', 'only')),
  pref_language text not null default 'any' check (pref_language in ('any', 'first', 'only')),
  updated_at timestamptz not null default now()
);
alter table private.roots enable row level security;
revoke all on private.roots from public, anon, authenticated, service_role;

alter table public.consents drop constraint consents_kind_check;
alter table public.consents add constraint consents_kind_check check (kind in ('adult', 'terms', 'privacy', 'sensitive', 'face', 'spicy', 'roots'));

alter table private.actions drop constraint actions_kind_check;
alter table private.actions add constraint actions_kind_check check (kind in ('pass', 'save_profile', 'save_roots'));

insert into private.config (key, value) values ('require_roots', 'false') on conflict (key) do nothing;

-- The lists, as RELIGIONS, COMMUNITIES, HOME_STATES and SPOKEN in src/domain/roots.ts.
create or replace function private.roots_religions()
returns text[] language sql immutable set search_path = '' as $$
  select array['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Parsi', 'Jewish', 'Spiritual', 'No religion', 'Other'];
$$;

create or replace function private.roots_communities(p_religion text)
returns text[] language sql immutable set search_path = '' as $$
  select case p_religion
    when 'Hindu' then array['Brahmin', 'Rajput', 'Kshatriya', 'Bania', 'Agarwal', 'Marwari', 'Maheshwari', 'Gupta', 'Kayastha', 'Khatri', 'Arora', 'Sindhi',
      'Jat', 'Gujjar', 'Yadav', 'Kurmi', 'Bhumihar', 'Maratha', 'Kunbi', 'Patel', 'Lingayat', 'Vokkaliga', 'Reddy', 'Kamma', 'Kapu',
      'Velama', 'Naidu', 'Nair', 'Ezhava', 'Iyer', 'Iyengar', 'Chettiar', 'Mudaliar', 'Pillai', 'Nadar', 'Gounder', 'Vanniyar', 'Thevar',
      'Karana', 'Khandayat', 'Baidya', 'Scheduled Caste', 'Scheduled Tribe']
    when 'Muslim' then array['Sunni', 'Shia', 'Syed', 'Sheikh', 'Pathan', 'Ansari', 'Qureshi', 'Memon', 'Bohra', 'Khoja', 'Mappila']
    when 'Christian' then array['Catholic', 'Protestant', 'Syrian Christian', 'Orthodox', 'Pentecostal', 'CSI', 'Born Again']
    when 'Sikh' then array['Jat Sikh', 'Khatri Sikh', 'Arora Sikh', 'Ramgarhia', 'Saini', 'Mazhabi', 'Ravidasia']
    when 'Buddhist' then array['Navayana', 'Mahayana', 'Theravada', 'Vajrayana']
    when 'Jain' then array['Digambar', 'Shwetambar', 'Oswal', 'Porwal', 'Agarwal Jain']
    when 'Parsi' then array['Parsi', 'Irani']
    when 'Jewish' then array['Bene Israel', 'Cochin Jewish', 'Baghdadi Jewish']
    else array[]::text[] end
  || case when p_religion = any (private.roots_religions()) then array['Other'] else array[]::text[] end;
$$;

create or replace function private.roots_states()
returns text[] language sql immutable set search_path = '' as $$
  select array['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
    'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh',
    'Lakshadweep', 'Puducherry', 'Outside India'];
$$;

create or replace function private.roots_languages()
returns text[] language sql immutable set search_path = '' as $$
  select array['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'ml', 'or', 'pa', 'as', 'ur', 'mai', 'sat', 'ks', 'ne', 'kok', 'sd', 'doi', 'mni', 'brx', 'sa'];
$$;
revoke all on function private.roots_religions(), private.roots_communities(text), private.roots_states(), private.roots_languages() from public, anon, authenticated;

-- Whether a's "only" preferences let b through (rootsAllow in src/domain/roots.ts). Discover asks it both ways.
create or replace function private.roots_allow(a private.roots, b private.roots)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when coalesce(a.pref_religion, 'any') <> 'only' and coalesce(a.pref_community, 'any') <> 'only' and coalesce(a.pref_language, 'any') <> 'only' then true
    when a.user_id is null or b.user_id is null then false
    else (a.pref_religion <> 'only' or a.religion = b.religion)
     and (a.pref_community <> 'only' or (a.community is not null and a.community <> 'Other' and a.community = b.community and a.religion = b.religion))
     and (a.pref_language <> 'only' or a.languages && b.languages)
  end;
$$;

-- How far up a's Discover b comes, after Boosts and Pink Gold (rootsScore in src/domain/roots.ts).
create or replace function private.roots_score(a private.roots, b private.roots)
returns int language sql immutable set search_path = '' as $$
  select case when a.user_id is null or b.user_id is null then 0 else
      (case when a.pref_religion <> 'any' and a.religion = b.religion then 4 else 0 end)
    + (case when a.pref_community <> 'any' and a.community is not null and a.community <> 'Other' and a.community = b.community and a.religion = b.religion then 2 else 0 end)
    + (case when a.pref_language <> 'any' and a.languages && b.languages then 2 else 0 end)
    + (case when a.home_state is not null and a.home_state <> 'Outside India' and a.home_state = b.home_state then 1 else 0 end)
  end;
$$;
revoke all on function private.roots_allow(private.roots, private.roots), private.roots_score(private.roots, private.roots) from public, anon, authenticated;

-- What a card shows, and only where the card may be shown: my own, someone I share an invite with
-- (no block), or someone Discover handed me today (no block). Never the preferences.
create or replace function private.roots_card(p_person uuid)
returns table (religion text, community text, languages text[], home_state text, hometown text)
language sql stable security definer set search_path = '' as $$
  select r.religion, r.community, r.languages, r.home_state, r.hometown
  from private.roots r
  where r.user_id = p_person
    and auth.uid() is not null
    and (p_person = auth.uid()
         or private.shares_invite(auth.uid(), p_person)
         or (not private.blocked_pair(auth.uid(), p_person)
             and exists (select 1 from private.discover_seen s where s.user_id = auth.uid() and s.card_id = p_person and s.at > now() - interval '1 day')));
$$;
revoke all on function private.roots_card(uuid) from public, anon;
grant execute on function private.roots_card(uuid) to authenticated;

-- The card: as in 20261126000007_pink_gold.sql, plus the roots at the end.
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
       rc.hometown
from public.profiles p
left join public.trust_scores t on t.profile_id = p.id
cross join lateral private.vouch_summary(p.id) vs
left join lateral private.roots_card(p.id) rc on true;
revoke all on public.profile_cards from anon, authenticated;
grant select on public.profile_cards to authenticated;

create or replace function public.my_roots()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r private.roots;
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  select * into r from private.roots where user_id = me;
  if r.user_id is null then return null; end if;
  return jsonb_build_object('religion', r.religion, 'community', r.community, 'languages', to_jsonb(r.languages),
    'home_state', r.home_state, 'hometown', r.hometown,
    'prefs', jsonb_build_object('religion', r.pref_religion, 'community', r.pref_community, 'language', r.pref_language));
end $$;

create or replace function public.save_roots(p_religion text, p_community text, p_languages text[], p_home_state text, p_hometown text,
                                             p_pref_religion text, p_pref_community text, p_pref_language text, p_agree boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  langs text[] := coalesce(p_languages, '{}');
  town text := nullif(btrim(coalesce(p_hometown, '')), '');
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  if not exists (select 1 from profiles where id = me) then raise exception using errcode = 'PL002', message = 'Finish setting up first.'; end if;
  if not coalesce(p_agree, false) then
    raise exception using errcode = 'PL254', message = 'Agree to how Pinkilock uses your religion and community first.';
  end if;
  if p_religion is null or not (p_religion = any (private.roots_religions())) then
    raise exception using errcode = 'PL249', message = 'Pick your religion.';
  end if;
  if p_community is not null and not (p_community = any (private.roots_communities(p_religion))) then
    raise exception using errcode = 'PL250', message = 'Pick your community from the list, or Prefer not to say.';
  end if;
  if cardinality(langs) > 5 or (select count(distinct l) from unnest(langs) l) <> cardinality(langs)
     or exists (select 1 from unnest(langs) l where l is null or not (l = any (private.roots_languages()))) then
    raise exception using errcode = 'PL251', message = 'Pick up to five languages from the list.';
  end if;
  if p_home_state is not null and not (p_home_state = any (private.roots_states())) then
    raise exception using errcode = 'PL252', message = 'Pick your home state from the list.';
  end if;
  if town is not null and not private.custom_area_ok(town) then
    raise exception using errcode = 'PL253', message = 'Your hometown should be a place name, without contact details.';
  end if;
  if coalesce(p_pref_religion, '') not in ('any', 'first', 'only') or coalesce(p_pref_community, '') not in ('any', 'first', 'only')
     or coalesce(p_pref_language, '') not in ('any', 'first', 'only') then
    raise exception using errcode = 'PL255', message = 'That is not a Discover choice.';
  end if;
  if (select count(*) from private.actions where user_id = me and kind = 'save_roots' and at > now() - interval '1 day') >= 20 then
    raise exception using errcode = 'PL027', message = 'You have changed your profile a lot today. Try again tomorrow.';
  end if;
  insert into private.actions (user_id, kind) values (me, 'save_roots');
  insert into public.consents (user_id, kind, version) values (me, 'roots', private.config_text('legal_version')) on conflict do nothing;
  insert into private.roots (user_id, religion, community, languages, home_state, hometown, pref_religion, pref_community, pref_language)
  values (me, p_religion, p_community, langs, p_home_state, town, p_pref_religion, p_pref_community, p_pref_language)
  on conflict (user_id) do update set religion = excluded.religion, community = excluded.community, languages = excluded.languages,
    home_state = excluded.home_state, hometown = excluded.hometown, pref_religion = excluded.pref_religion,
    pref_community = excluded.pref_community, pref_language = excluded.pref_language, updated_at = now();
  return public.my_roots();
end $$;

revoke all on function public.my_roots(), public.save_roots(text, text, text[], text, text, text, text, text, boolean) from public, anon;
grant execute on function public.my_roots(), public.save_roots(text, text, text[], text, text, text, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Discover: as in 20261126000007_pink_gold.sql, plus roots. Religion first (when `require_roots`
-- is on); "only" both ways; after Boosts and Pink Gold, shared roots come first. Each card is read
-- again after it is recorded as seen, so private.roots_card lets its roots through.
-- ---------------------------------------------------------------------------------------------
create or replace function public.discover(p_limit integer default 20)
returns setof profile_cards language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_city text;
  mine private.roots;
  want int := least(greatest(coalesce(p_limit, 20), 1), 20);
  served int := 0;
  used int;
  card public.profile_cards;
begin
  if me is null then raise exception using errcode = 'PL001', message = 'Sign in first.'; end if;
  select city into my_city from profiles where id = me;
  if not found then raise exception using errcode = 'PL002', message = 'Finish setting up first.'; end if;
  select * into mine from private.roots where user_id = me;
  if mine.user_id is null and private.config_on('require_roots') then
    raise exception using errcode = 'PL256', message = 'Add your religion on Me first.';
  end if;
  select count(*) into used from private.discover_seen where user_id = me and at > now() - interval '1 day';

  for card in
    select c.* from profile_cards c
    left join private.roots o on o.user_id = c.id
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
    -- A boosted card (D104) first, then Pink Gold members (D115), then shared roots (D132); each
    -- group in a fresh order every day, the same all day, and different for every person.
    order by exists (select 1 from private.wallets w where w.user_id = c.id and w.boost_until > now()) desc,
             private.is_pink_gold(c.id) desc,
             private.roots_score(mine, o) desc,
             md5(me::text || c.id::text || current_date::text)
  loop
    if exists (select 1 from private.discover_seen s where s.user_id = me and s.card_id = card.id and s.at > now() - interval '1 day') then
      return query select * from profile_cards where id = card.id;
    elsif used < 200 then
      -- The card's account can be deleted between picking it and recording it (another person,
      -- at that moment): skip that card rather than fail the page.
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

-- The data download has my roots and preferences.
do $$ begin
  execute 'alter function public.export_my_data() rename to export_before_roots';
  execute 'alter function public.export_before_roots() set schema private';
end $$;
revoke all on function private.export_before_roots() from public, anon, authenticated;

create or replace function public.export_my_data()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return private.export_before_roots() || jsonb_build_object('roots', public.my_roots());
end $$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
