-- Dead Hungry online: friend codes, cafe raids and food orders.
-- Paste all of this into Supabase > SQL Editor and press Run. It is safe to run again: nothing is deleted.
-- The tables sit in a private schema that the game cannot read. Players only reach them through the functions below,
-- and every function works on the signed-in player's own rows or on a cafe whose code the player knows.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.cafes (
  owner uuid not null references auth.users (id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  code text not null unique check (code ~ '^[0-9A-F]{8}$'),
  name text not null check (char_length(name) between 1 and 16),
  level int not null check (level between 1 and 999),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, slot)
);
create table if not exists private.raids (
  id uuid primary key default gen_random_uuid(),
  raider uuid not null references auth.users (id) on delete cascade,
  raider_slot smallint not null,
  raider_name text not null,
  victim uuid not null references auth.users (id) on delete cascade,
  victim_slot smallint not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  won boolean,
  portions int
);
create index if not exists raids_raider on private.raids (raider, started_at);
create index if not exists raids_victim on private.raids (victim, victim_slot, finished_at);
-- food orders between friends. One is open until it is filled, and finished once closed_at is set
create table if not exists private.orders (
  id uuid primary key default gen_random_uuid(),
  asker uuid not null references auth.users (id) on delete cascade,
  asker_slot smallint not null,
  asker_name text not null,
  cook uuid not null references auth.users (id) on delete cascade,
  cook_slot smallint not null,
  cook_name text not null,
  recipe text not null check (recipe ~ '^[a-z_]{3,24}$'),
  asked_at timestamptz not null default now(),
  filled_at timestamptz,
  closed_at timestamptz
);
create index if not exists orders_asker on private.orders (asker, asker_slot, asked_at);
create index if not exists orders_cook on private.orders (cook, cook_slot, asked_at);
-- food a friend sent without being asked. It is stored as an order that was filled right away
alter table private.orders add column if not exists gift boolean not null default false;
alter table private.orders enable row level security;
alter table private.cafes enable row level security;
alter table private.raids enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

create or replace function private.new_code() returns text language sql volatile set search_path = '' as
$$ select upper(left(replace(gen_random_uuid()::text, '-', ''), 8)) $$;

-- seconds until this player may raid that cafe again (once every 20 hours)
create or replace function private.raid_wait(p_raider uuid, p_rslot int, p_victim uuid, p_vslot int) returns int
language sql stable set search_path = '' as $$
  select greatest(0, coalesce(ceil(extract(epoch from max(started_at) + interval '20 hours' - now())), 0))::int
  from private.raids where raider = p_raider and raider_slot = p_rslot and victim = p_victim and victim_slot = p_vslot
$$;
revoke all on all functions in schema private from public, anon, authenticated;

-- share or update your own cafe. Returns your friend code
create or replace function public.cafe_save(p_slot int, p_name text, p_level int, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); nm text; c text;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_slot is null or p_slot not between 1 and 3 then raise exception 'bad slot'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 30000 then raise exception 'bad cafe'; end if;
  nm := left(btrim(regexp_replace(coalesce(p_name, ''), '[<>&"`\\[:cntrl:]]', '', 'g')), 16);
  if nm = '' then nm := 'Dead Hungry'; end if;
  insert into private.cafes as t (owner, slot, code, name, level, data)
  values (me, p_slot, private.new_code(), nm, least(999, greatest(1, coalesce(p_level, 1))), p_data)
  on conflict (owner, slot) do update set name = excluded.name, level = excluded.level, data = excluded.data, updated_at = now()
  returning t.code into c;
  return jsonb_build_object('code', c, 'now', now());
end $$;

-- look up cafes by friend code, 12 at most
create or replace function public.cafe_get(p_slot int, p_codes text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_codes is null or cardinality(p_codes) > 12 then raise exception 'too many codes'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'name', c.name, 'level', c.level, 'data', c.data,
      'mine', c.owner = me, 'wait', private.raid_wait(me, p_slot, c.owner, c.slot)))
    from private.cafes c where c.code = any (p_codes)), '[]'::jsonb);
end $$;

-- begin a raid: checks the 20 hour rule and hands back the newest copy of the cafe
create or replace function public.raid_start(p_slot int, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine private.cafes; c private.cafes; w int; rid uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  select * into mine from private.cafes where owner = me and slot = p_slot;
  if not found then return jsonb_build_object('error', 'offline'); end if;
  select * into c from private.cafes where code = p_code;
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if c.owner = me then return jsonb_build_object('error', 'own'); end if;
  w := private.raid_wait(me, p_slot, c.owner, c.slot);
  if w > 0 then return jsonb_build_object('error', 'wait', 'wait', w); end if;
  if (select count(*) from private.raids where raider = me and started_at > now() - interval '20 hours') >= 40 then
    return jsonb_build_object('error', 'limit'); end if;
  delete from private.raids where raider = me and started_at < now() - interval '30 days';
  insert into private.raids (raider, raider_slot, raider_name, victim, victim_slot)
  values (me, p_slot, mine.name, c.owner, c.slot) returning id into rid;
  return jsonb_build_object('id', rid, 'cafe', jsonb_build_object('code', c.code, 'name', c.name, 'level', c.level, 'data', c.data));
end $$;

-- report how your own raid went. Each raid can be finished once
create or replace function public.raid_finish(p_id uuid, p_won boolean, p_portions int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.raids set finished_at = now(), won = coalesce(p_won, false), portions = least(999, greatest(0, coalesce(p_portions, 0)))
  where id = p_id and raider = auth.uid() and finished_at is null and started_at > now() - interval '1 hour';
  return found;
end $$;

-- who raided your own cafe since you last looked
create or replace function public.raid_inbox(p_slot int, p_after timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.at) from (
    select raider_name as name, won, portions, finished_at as at from private.raids
    where victim = me and victim_slot = p_slot and finished_at > p_after order by finished_at desc limit 20) r), '[]'::jsonb);
end $$;

-- swap your code for a new one, so people holding the old one can no longer find you. Orders still waiting for you are cleared
create or replace function public.cafe_newcode(p_slot int) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  update private.orders set closed_at = now() where cook = auth.uid() and cook_slot = p_slot and filled_at is null and closed_at is null;
  update private.cafes set code = private.new_code() where owner = auth.uid() and slot = p_slot returning code into c;
  return c;
end $$;

-- ask a friend to cook for you: once every 20 hours for each cafe
create or replace function public.order_ask(p_slot int, p_code text, p_recipe text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine private.cafes; c private.cafes; w int;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_recipe is null or p_recipe !~ '^[a-z_]{3,24}$' then raise exception 'bad recipe'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  select * into mine from private.cafes where owner = me and slot = p_slot;
  if not found then return jsonb_build_object('error', 'offline'); end if;
  select * into c from private.cafes where code = p_code;
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if c.owner = me then return jsonb_build_object('error', 'own'); end if;
  select greatest(0, coalesce(ceil(extract(epoch from max(asked_at) + interval '20 hours' - now())), 0))::int into w
  from private.orders where asker = me and asker_slot = p_slot and cook = c.owner and cook_slot = c.slot and not gift;
  if w > 0 then return jsonb_build_object('error', 'wait', 'wait', w); end if;
  if (select count(*) from private.orders where asker = me and not gift and asked_at > now() - interval '20 hours') >= 36 then
    return jsonb_build_object('error', 'limit'); end if;
  if (select count(*) from private.orders where cook = c.owner and cook_slot = c.slot and filled_at is null and closed_at is null
      and asked_at > now() - interval '3 days') >= 12 then return jsonb_build_object('error', 'full'); end if;
  delete from private.orders where asker = me and asked_at < now() - interval '30 days';
  insert into private.orders (asker, asker_slot, asker_name, cook, cook_slot, cook_name, recipe)
  values (me, p_slot, mine.name, c.owner, c.slot, c.name, p_recipe);
  return jsonb_build_object('ok', true);
end $$;

-- orders waiting for your cafe, and your own orders that are waiting or have arrived. Unfilled orders lapse after 3 days
create or replace function public.order_list(p_slot int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  return jsonb_build_object('gifts', true,
    'todo', coalesce((select jsonb_agg(to_jsonb(t) order by t.at) from (
      select id, asker_name as name, recipe, asked_at as at from private.orders
      where cook = me and cook_slot = p_slot and filled_at is null and closed_at is null and asked_at > now() - interval '3 days'
      order by asked_at limit 12) t), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(to_jsonb(t) order by t.done desc, t.at) from (
      select id, cook_name as name, recipe, filled_at is not null as done, asked_at as at from private.orders
      where asker = me and asker_slot = p_slot and closed_at is null and (filled_at is not null or asked_at > now() - interval '3 days')
      order by (filled_at is not null) desc, asked_at limit 20) t), '[]'::jsonb));
end $$;

-- give food to a friend: once every 20 hours for each cafe. Sending the same id again gives the same answer
create or replace function public.gift_send(p_slot int, p_code text, p_recipe text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine private.cafes; c private.cafes; w int;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_id is null or p_recipe is null or p_recipe !~ '^[a-z_]{3,24}$' then raise exception 'bad gift'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if exists (select 1 from private.orders where id = p_id) then
    if exists (select 1 from private.orders where id = p_id and cook = me and cook_slot = p_slot and gift) then return jsonb_build_object('ok', true); end if;
    raise exception 'bad gift'; end if;
  select * into mine from private.cafes where owner = me and slot = p_slot;
  if not found then return jsonb_build_object('error', 'offline'); end if;
  select * into c from private.cafes where code = p_code;
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if c.owner = me then return jsonb_build_object('error', 'own'); end if;
  perform pg_advisory_xact_lock(hashtextextended('gift' || c.owner::text, 0));
  select greatest(0, coalesce(ceil(extract(epoch from max(asked_at) + interval '20 hours' - now())), 0))::int into w
  from private.orders where cook = me and cook_slot = p_slot and asker = c.owner and asker_slot = c.slot and gift;
  if w > 0 then return jsonb_build_object('error', 'wait', 'wait', w); end if;
  if (select count(*) from private.orders where asker = c.owner and asker_slot = c.slot and gift and closed_at is null) >= 8 then
    return jsonb_build_object('error', 'full'); end if;
  insert into private.orders (id, asker, asker_slot, asker_name, cook, cook_slot, cook_name, recipe, filled_at, gift)
  values (p_id, c.owner, c.slot, c.name, me, p_slot, mine.name, p_recipe, now(), true);
  return jsonb_build_object('ok', true);
end $$;

-- send the food for an order made to your own cafe. Asking again gives the same answer, in case the first reply got lost
create or replace function public.order_fill(p_slot int, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  update private.orders set filled_at = now()
  where id = p_id and cook = me and cook_slot = p_slot and filled_at is null and closed_at is null and asked_at > now() - interval '73 hours';
  if found then return true; end if;
  return exists (select 1 from private.orders where id = p_id and cook = me and cook_slot = p_slot and filled_at is not null);
end $$;

-- turn down an order made to your own cafe
create or replace function public.order_decline(p_slot int, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.orders set closed_at = now()
  where id = p_id and cook = auth.uid() and cook_slot = p_slot and filled_at is null and closed_at is null;
  return found;
end $$;

-- confirm that food for your own orders has arrived in your game
create or replace function public.order_take(p_slot int, p_ids uuid[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_ids is null or cardinality(p_ids) > 20 then raise exception 'too many orders'; end if;
  update private.orders set closed_at = now()
  where id = any (p_ids) and asker = auth.uid() and asker_slot = p_slot and filled_at is not null and closed_at is null;
  return found;
end $$;

-- take your own cafe offline
create or replace function public.cafe_delete(p_slot int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.orders set closed_at = now() where closed_at is null
    and ((asker = auth.uid() and asker_slot = p_slot) or (cook = auth.uid() and cook_slot = p_slot and filled_at is null));
  delete from private.cafes where owner = auth.uid() and slot = p_slot;
  return found;
end $$;

-- only signed-in players may call these (guests count as signed in)
revoke all on function public.cafe_save(int, text, int, jsonb), public.cafe_get(int, text[]), public.raid_start(int, text),
  public.raid_finish(uuid, boolean, int), public.raid_inbox(int, timestamptz), public.cafe_newcode(int), public.cafe_delete(int),
  public.order_ask(int, text, text), public.order_list(int), public.order_fill(int, uuid), public.order_decline(int, uuid), public.order_take(int, uuid[]), public.gift_send(int, text, text, uuid) from public, anon;
grant execute on function public.cafe_save(int, text, int, jsonb), public.cafe_get(int, text[]), public.raid_start(int, text),
  public.raid_finish(uuid, boolean, int), public.raid_inbox(int, timestamptz), public.cafe_newcode(int), public.cafe_delete(int),
  public.order_ask(int, text, text), public.order_list(int), public.order_fill(int, uuid), public.order_decline(int, uuid), public.order_take(int, uuid[]), public.gift_send(int, text, text, uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
