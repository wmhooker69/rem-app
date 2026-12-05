-- =============================================================
-- REM · Real Estate by Marion · database schema
-- Run once in Supabase → SQL Editor. Safe to re-run.
-- =============================================================

-- ---------- Profiles: one row per login ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  phone       text,
  role        text not null default 'client' check (role in ('client', 'agent')),
  created_at  timestamptz not null default now()
);

-- Create a profile automatically whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True when the logged-in user is Marion (or another agent).
create or replace function public.is_agent()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'agent'
  );
$$;

-- ---------- What each client is looking for ----------
create table if not exists public.search_criteria (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  state            text not null,                 -- 2-letter, e.g. PA
  cities           text[] not null default '{}',  -- empty = any city in state
  neighborhoods    text[] not null default '{}',  -- empty = any neighborhood
  min_sqft         int,
  max_sqft         int,
  min_bedrooms     int,
  max_bedrooms     int,
  min_bathrooms    numeric(3,1),
  max_bathrooms    numeric(3,1),
  min_price        int,
  max_price        int,
  min_lot_acres    numeric(6,2),
  max_lot_acres    numeric(6,2),
  timeframe        text not null check (timeframe in ('1-3 months', '3-6 months', '6-12 months', '12-24 months')),
  pushes_paused    boolean not null default false,
  updated_at       timestamptz not null default now()
);

-- ---------- Homes for sale (sample data for now) ----------
create table if not exists public.listings (
  id            bigint generated always as identity primary key,
  address       text not null,
  city          text not null,
  state         text not null,
  neighborhood  text not null,
  price         int not null,
  bedrooms      int not null,
  bathrooms     numeric(3,1) not null,
  sqft          int not null,
  lot_acres     numeric(6,2) not null,
  year_built    int not null,
  description   text not null,
  photo_hue     int not null default 180,  -- color for the placeholder picture
  listed_on     date not null default current_date,
  status        text not null default 'active' check (status in ('active', 'pending', 'sold'))
);

create index if not exists listings_search_idx on public.listings (state, city, price);

-- Homes a buyer adds themselves (seen on a drive, a sign, another site).
-- added_by is null for Marion's listings. A buyer's own home is private to
-- them and Marion, is never matched to other buyers, and may leave out
-- facts the buyer doesn't know yet.
alter table public.listings add column if not exists added_by uuid references public.profiles (id) on delete cascade;
alter table public.listings alter column neighborhood drop not null;
alter table public.listings alter column price        drop not null;
alter table public.listings alter column bedrooms     drop not null;
alter table public.listings alter column bathrooms    drop not null;
alter table public.listings alter column sqft         drop not null;
alter table public.listings alter column lot_acres    drop not null;
alter table public.listings alter column year_built   drop not null;
create index if not exists listings_added_by_idx on public.listings (added_by) where added_by is not null;

-- Timeframe options changed: drop 'As soon as possible', add '12-24 months'.
-- Dropped and re-added by name so re-running this file updates an existing database.
alter table public.search_criteria drop constraint if exists search_criteria_timeframe_check;
alter table public.search_criteria add constraint search_criteria_timeframe_check
  check (timeframe in ('1-3 months', '3-6 months', '6-12 months', '12-24 months'));

-- Bedrooms and bathrooms are now ranges, not just a minimum.
alter table public.search_criteria add column if not exists max_bedrooms  int;
alter table public.search_criteria add column if not exists max_bathrooms numeric(3,1);

-- ---------- Homes sent to a client (the daily batches) ----------
create table if not exists public.deliveries (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  listing_id    bigint not null references public.listings (id) on delete cascade,
  delivered_on  date not null default current_date,
  status        text not null default 'new' check (status in ('new', 'favorite', 'removed')),
  unique (user_id, listing_id)       -- never send the same home twice
);

create index if not exists deliveries_user_idx on public.deliveries (user_id, delivered_on desc);

-- 'batch' = sent by the daily batch; 'client' = the buyer added it.
alter table public.deliveries add column if not exists source text not null default 'batch'
  check (source in ('batch', 'client'));

-- ---------- Showing requests ----------
create table if not exists public.showing_requests (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  listing_id      bigint not null references public.listings (id) on delete cascade,
  preferred_times text not null,
  note            text,
  status          text not null default 'requested' check (status in ('requested', 'scheduled', 'completed', 'cancelled')),
  created_at      timestamptz not null default now()
);

-- ---------- Agent follow-up tasks ----------
create table if not exists public.agent_tasks (
  id          bigint generated always as identity primary key,
  client_id   uuid not null references public.profiles (id) on delete cascade,
  listing_id  bigint references public.listings (id) on delete set null,
  kind        text not null,
  title       text not null,
  due_on      date not null default current_date,
  done        boolean not null default false,
  created_at  timestamptz not null default now()
);

-- =============================================================
-- Table permissions. Newer Supabase projects don't grant these
-- automatically. Logged-out visitors (anon) get nothing; logged-in
-- users get only what the app needs, and RLS below narrows it to
-- their own rows. The server's admin key (service_role) gets everything.
-- =============================================================
grant usage on schema public to anon, authenticated, service_role;

grant select                 on public.profiles          to authenticated;
grant select, insert, update on public.search_criteria   to authenticated;
grant select                 on public.listings          to authenticated;
grant select, update         on public.deliveries        to authenticated;
grant select, insert, update on public.showing_requests  to authenticated;
grant select, insert, update on public.agent_tasks       to authenticated;

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant usage on all sequences in schema public to authenticated;

grant execute on function public.is_agent() to authenticated;

-- =============================================================
-- Row Level Security: clients see only their own rows,
-- the agent sees everything.
-- =============================================================
alter table public.profiles          enable row level security;
alter table public.search_criteria   enable row level security;
alter table public.listings          enable row level security;
alter table public.deliveries        enable row level security;
alter table public.showing_requests  enable row level security;
alter table public.agent_tasks       enable row level security;

drop policy if exists "own profile or agent" on public.profiles;
create policy "own profile or agent" on public.profiles
  for select using (id = auth.uid() or public.is_agent());

-- No update policy on profiles: name and phone come from sign-up, and
-- the agent role is set by hand in the SQL editor (see README).

drop policy if exists "own criteria or agent" on public.search_criteria;
create policy "own criteria or agent" on public.search_criteria
  for select using (user_id = auth.uid() or public.is_agent());

drop policy if exists "write own criteria" on public.search_criteria;
create policy "write own criteria" on public.search_criteria
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Marion's listings are visible to every logged-in user; a home a buyer
-- added is visible only to that buyer and the agent.
drop policy if exists "logged-in users read listings" on public.listings;
create policy "logged-in users read listings" on public.listings
  for select to authenticated
  using (added_by is null or added_by = auth.uid() or public.is_agent());

drop policy if exists "own deliveries or agent" on public.deliveries;
create policy "own deliveries or agent" on public.deliveries
  for select using (user_id = auth.uid() or public.is_agent());

-- Clients may change the status (favorite/remove) of homes sent to them.
-- New deliveries are created only by the server's daily batch.
drop policy if exists "update own deliveries" on public.deliveries;
create policy "update own deliveries" on public.deliveries
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own showings or agent" on public.showing_requests;
create policy "own showings or agent" on public.showing_requests
  for select using (user_id = auth.uid() or public.is_agent());

drop policy if exists "request own showings" on public.showing_requests;
create policy "request own showings" on public.showing_requests
  for insert with check (user_id = auth.uid());

-- Marion can deny a request or cancel a scheduled showing, with a reason
-- the buyer sees (declined/cancelled are final).
alter table public.showing_requests add column if not exists close_reason text;
alter table public.showing_requests drop constraint if exists showing_requests_close_reason_check;
alter table public.showing_requests add constraint showing_requests_close_reason_check
  check (close_reason in ('home_removed', 'home_sold', 'listing_cancelled', 'under_contract'));
alter table public.showing_requests add column if not exists response_note text
  check (length(response_note) <= 500);
alter table public.showing_requests add column if not exists responded_at timestamptz;
alter table public.showing_requests drop constraint if exists showing_requests_status_check;
alter table public.showing_requests add constraint showing_requests_status_check
  check (status in ('requested', 'scheduled', 'completed', 'declined', 'cancelled'));

drop policy if exists "agent updates showings" on public.showing_requests;
create policy "agent updates showings" on public.showing_requests
  for update using (public.is_agent());

-- Clients' actions create tasks for Marion; only Marion reads or edits them.
drop policy if exists "clients create own tasks" on public.agent_tasks;
create policy "clients create own tasks" on public.agent_tasks
  for insert with check (client_id = auth.uid());

drop policy if exists "agent reads tasks" on public.agent_tasks;
create policy "agent reads tasks" on public.agent_tasks
  for select using (public.is_agent());

drop policy if exists "agent updates tasks" on public.agent_tasks;
create policy "agent updates tasks" on public.agent_tasks
  for update using (public.is_agent());

-- =============================================================
-- Matching: which homes fit a client's criteria
-- =============================================================

-- Shared rule: does this listing fit these criteria?
create or replace function public.listing_matches(l public.listings, c public.search_criteria)
returns boolean language sql immutable set search_path = '' as $$
  select l.status = 'active'
    and l.added_by is null              -- buyers' own homes are never sent to anyone
    and upper(l.state) = upper(c.state)
    and (cardinality(c.cities) = 0
         or lower(l.city) in (select lower(x) from unnest(c.cities) x))
    and (cardinality(c.neighborhoods) = 0
         or lower(l.neighborhood) in (select lower(x) from unnest(c.neighborhoods) x))
    and (c.min_sqft      is null or l.sqft      >= c.min_sqft)
    and (c.max_sqft      is null or l.sqft      <= c.max_sqft)
    and (c.min_bedrooms  is null or l.bedrooms  >= c.min_bedrooms)
    and (c.max_bedrooms  is null or l.bedrooms  <= c.max_bedrooms)
    and (c.min_bathrooms is null or l.bathrooms >= c.min_bathrooms)
    and (c.max_bathrooms is null or l.bathrooms <= c.max_bathrooms)
    and (c.min_price     is null or l.price     >= c.min_price)
    and (c.max_price     is null or l.price     <= c.max_price)
    and (c.min_lot_acres is null or l.lot_acres >= c.min_lot_acres)
    and (c.max_lot_acres is null or l.lot_acres <= c.max_lot_acres);
$$;

-- The next homes to send a client: matches they haven't been sent yet,
-- newest listings first. Called only by the server's daily batch.
create or replace function public.next_matches(p_user uuid, p_limit int default 5)
returns setof public.listings language sql stable security definer set search_path = '' as $$
  select l.*
  from public.listings l
  join public.search_criteria c on c.user_id = p_user
  where public.listing_matches(l, c)
    and not exists (
      select 1 from public.deliveries d
      where d.user_id = p_user and d.listing_id = l.id
    )
  order by l.listed_on desc, l.id
  limit p_limit;
$$;

revoke execute on function public.next_matches(uuid, int) from public, anon, authenticated;
grant execute on function public.next_matches(uuid, int) to service_role;

-- How many homes match the logged-in client's search, and how many are still unsent.
create or replace function public.my_match_counts()
returns table (total int, unsent int) language sql stable security definer set search_path = '' as $$
  select
    count(*)::int,
    count(*) filter (where not exists (
      select 1 from public.deliveries d
      where d.user_id = auth.uid() and d.listing_id = l.id
    ))::int
  from public.listings l
  join public.search_criteria c on c.user_id = auth.uid()
  where public.listing_matches(l, c);
$$;

revoke execute on function public.my_match_counts() from public, anon;
grant execute on function public.my_match_counts() to authenticated;

-- =============================================================
-- Client folders: shared follow-up notes between a client and Marion
-- =============================================================
create table if not exists public.folder_notes (
  id           bigint generated always as identity primary key,
  client_id    uuid not null references public.profiles (id) on delete cascade,
  author_id    uuid not null references public.profiles (id) on delete cascade,
  author_name  text not null,   -- stored so clients can see who wrote it
  author_role  text not null check (author_role in ('client', 'agent')),
  body         text not null check (length(body) between 1 and 2000),
  created_at   timestamptz not null default now()
);

create index if not exists folder_notes_client_idx on public.folder_notes (client_id, created_at desc);

alter table public.folder_notes enable row level security;

grant select, insert on public.folder_notes to authenticated;
grant all on public.folder_notes to service_role;
grant usage on all sequences in schema public to authenticated;

-- A client sees only their own folder; the agent sees every folder.
drop policy if exists "read own folder or agent" on public.folder_notes;
create policy "read own folder or agent" on public.folder_notes
  for select using (client_id = auth.uid() or public.is_agent());

-- Notes are always signed by the person writing them, with their real role.
drop policy if exists "write in own folder or agent" on public.folder_notes;
create policy "write in own folder or agent" on public.folder_notes
  for insert with check (
    author_id = auth.uid()
    and (
      (client_id = auth.uid() and author_role = 'client')
      or (public.is_agent() and author_role = 'agent')
    )
  );

-- Task types (kept here so re-running this file updates an existing table).
alter table public.agent_tasks drop constraint if exists agent_tasks_kind_check;
alter table public.agent_tasks add constraint agent_tasks_kind_check
  check (kind in ('new_client', 'criteria_updated', 'showing_request', 'pushes_paused', 'client_note', 'home_added'));

-- =============================================================
-- Editing and deleting folder notes (authors only)
-- =============================================================
alter table public.folder_notes add column if not exists updated_at timestamptz;

-- Only the text can change; who wrote it and whose folder it's in are fixed.
revoke update on public.folder_notes from authenticated;
grant update (body, updated_at) on public.folder_notes to authenticated;
grant delete on public.folder_notes to authenticated;

drop policy if exists "authors edit own notes" on public.folder_notes;
create policy "authors edit own notes" on public.folder_notes
  for update using (author_id = auth.uid()) with check (author_id = auth.uid());

drop policy if exists "authors delete own notes" on public.folder_notes;
create policy "authors delete own notes" on public.folder_notes
  for delete using (author_id = auth.uid());

-- =============================================================
-- Link previews (OpenGraph): public facts about one active listing
-- =============================================================
-- Link previewers (iMessage, Slack, Facebook) aren't logged in, so they
-- can't read listings. This returns only the marketing facts a public
-- listing shows anyway, for active listings only, and nothing about buyers.
create or replace function public.listing_preview(p_listing_id bigint)
returns table (
  id bigint, address text, city text, state text, neighborhood text,
  price integer, bedrooms integer, bathrooms numeric, sqft integer,
  lot_acres numeric, photo_hue integer
)
language sql stable security definer set search_path = public as $$
  select l.id, l.address, l.city, l.state, l.neighborhood,
         l.price, l.bedrooms, l.bathrooms, l.sqft, l.lot_acres, l.photo_hue
  from public.listings l
  where l.id = p_listing_id and l.status = 'active' and l.added_by is null;
$$;
revoke execute on function public.listing_preview(bigint) from public;
grant execute on function public.listing_preview(bigint) to anon, authenticated;

-- =============================================================
-- Buyers adding a home to their own list
-- =============================================================

-- Search Marion's active listings by any mix of address, street,
-- neighborhood, city and state ("bragg rd", "haymount", "fayetteville nc").
-- Every word must appear. Runs as the caller, so RLS still applies.
create or replace function public.find_listings(p_query text, p_limit int default 20)
returns table (
  id bigint, address text, city text, state text, neighborhood text,
  price integer, bedrooms integer, bathrooms numeric, sqft integer,
  lot_acres numeric, photo_hue integer, in_my_homes boolean
)
language sql stable set search_path = public as $$
  select l.id, l.address, l.city, l.state, l.neighborhood,
         l.price, l.bedrooms, l.bathrooms, l.sqft, l.lot_acres, l.photo_hue,
         exists (select 1 from public.deliveries d
                 where d.user_id = auth.uid() and d.listing_id = l.id and d.status <> 'removed')
  from public.listings l
  where l.status = 'active'
    and l.added_by is null
    and length(trim(coalesce(p_query, ''))) >= 2
    and not exists (
      select 1
      from unnest(regexp_split_to_array(lower(trim(p_query)), '[[:space:],]+')) w
      where w <> ''
        and position(w in lower(concat_ws(' ', l.address, l.neighborhood, l.city, l.state))) = 0
    )
  order by l.city, l.address
  limit least(greatest(p_limit, 1), 50);
$$;
revoke execute on function public.find_listings(text, int) from public, anon;
grant execute on function public.find_listings(text, int) to authenticated;

-- Add one of Marion's listings to the caller's homes. A removed copy comes back.
-- Returns whether it was already there (and not removed).
create or replace function public.add_listing_to_my_homes(p_listing_id bigint)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_had  boolean;
begin
  if v_user is null or exists (select 1 from profiles where id = v_user and role = 'agent') then
    raise exception 'Only buyers can add homes';
  end if;
  if not exists (select 1 from listings where id = p_listing_id and status = 'active' and added_by is null) then
    raise exception 'That home isn''t available';
  end if;

  select status <> 'removed' into v_had
  from deliveries where user_id = v_user and listing_id = p_listing_id;

  insert into deliveries (user_id, listing_id, source)
  values (v_user, p_listing_id, 'client')
  on conflict (user_id, listing_id) do update
    set status = 'new', delivered_on = current_date
    where deliveries.status = 'removed';

  return coalesce(v_had, false);
end;
$$;
revoke execute on function public.add_listing_to_my_homes(bigint) from public, anon;
grant execute on function public.add_listing_to_my_homes(bigint) to authenticated;

-- Add a home that isn't in Marion's listings. Only the address, city and
-- state are required. Adding the same address again returns the same home.
create or replace function public.add_my_own_home(
  p_address text, p_city text, p_state text, p_neighborhood text,
  p_price int, p_bedrooms int, p_bathrooms numeric, p_sqft int, p_lot_acres numeric,
  p_note text
)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_id   bigint;
begin
  if v_user is null or exists (select 1 from profiles where id = v_user and role = 'agent') then
    raise exception 'Only buyers can add homes';
  end if;
  if length(trim(coalesce(p_address, ''))) not between 3 and 120
     or length(trim(coalesce(p_city, ''))) not between 1 and 60
     or upper(coalesce(p_state, '')) !~ '^[A-Z]{2}$'
     or length(coalesce(p_neighborhood, '')) > 60
     or length(coalesce(p_note, '')) > 1000
     or p_price < 0 or p_bedrooms < 0 or p_bathrooms < 0 or p_sqft < 0 or p_lot_acres < 0 then
    raise exception 'Please check the home''s details';
  end if;

  select id into v_id from listings
  where added_by = v_user
    and lower(trim(address)) = lower(trim(p_address))
    and lower(trim(city)) = lower(trim(p_city))
    and upper(state) = upper(p_state);

  if v_id is null then
    insert into listings (address, city, state, neighborhood, price, bedrooms, bathrooms,
                          sqft, lot_acres, year_built, description, photo_hue, added_by)
    values (trim(p_address), trim(p_city), upper(p_state), nullif(trim(p_neighborhood), ''),
            p_price, p_bedrooms, p_bathrooms, p_sqft, p_lot_acres, null,
            coalesce(trim(p_note), ''), floor(random() * 360)::int, v_user)
    returning id into v_id;
  end if;

  insert into deliveries (user_id, listing_id, source)
  values (v_user, v_id, 'client')
  on conflict (user_id, listing_id) do update
    set status = 'new', delivered_on = current_date
    where deliveries.status = 'removed';

  return v_id;
end;
$$;
revoke execute on function public.add_my_own_home(text, text, text, text, int, int, numeric, int, numeric, text) from public, anon;
grant execute on function public.add_my_own_home(text, text, text, text, int, int, numeric, int, numeric, text) to authenticated;
