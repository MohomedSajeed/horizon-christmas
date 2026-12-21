-- =============================================================================
-- HORIZON CAMPUS — INTERACTIVE 3D CHRISTMAS TREE (PRODUCTION SUPABASE SCHEMA)
-- Paste this ENTIRE file into: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Handles 6,000+ students (up to 18,000+ ornaments) with built-in server security!
-- =============================================================================

-- 1. PRIVATE ADMIN SETTINGS TABLE (Public cannot read this table!)
create table if not exists public.admin_settings (
  key text primary key,
  value text not null
);

-- Default Admin PIN (CHANGE 'horizon2026' to your own secret PIN before launch!)
insert into public.admin_settings (key, value)
values ('admin_pin', 'horizon2026')
on conflict (key) do nothing;

alter table public.admin_settings enable row level security;
-- No public select/insert/update/delete policies on admin_settings -> 100% private!

-- 2. ORNAMENTS TABLE
create table if not exists public.ornaments (
  id text primary key,
  device_id text not null,
  student_name text not null check (char_length(student_name) between 2 and 50),
  faculty text default '',
  note text default '' check (char_length(note) <= 120),
  config jsonb not null,
  position jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ornaments_created_at on public.ornaments (created_at desc);
create index if not exists idx_ornaments_device_id on public.ornaments (device_id);

-- 3. CUSTOM WISHES LIST TABLE (Managed via Admin Login!)
create table if not exists public.wishes (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 5 and 320),
  created_at timestamptz not null default now()
);

-- Seed starter Horizon Campus wishes only if table is empty
insert into public.wishes (text)
select w from unnest(array[
  'Wishing you a peaceful Christmas and a rewarding year ahead, {name}. Thank you for being part of the Horizon Campus community.',
  'Warmest season''s greetings, {name}. May the holidays bring quiet rest, time with the people you love, and fresh energy for 2027.',
  'Dear {name}, thank you for helping decorate our campus tree. May your coming year be filled with curiosity, growth, and proud milestones.',
  'Merry Christmas, {name}. From everyone at Horizon Campus, we wish you joy this season and every success in the chapters ahead.',
  'May this festive season bring warmth to your home and clarity to your goals, {name}. Happy holidays from Horizon Campus.',
  'Dear {name}, may the year ahead reward your hard work with new opportunities, lasting friendships, and meaningful achievements.',
  'Season''s greetings, {name}. Take a moment to celebrate everything you accomplished this year — the Horizon Campus family is proud of you.',
  'Wishing you and your family a bright, joyful Christmas and a healthy, inspiring New Year, {name}.',
  'Dear {name}, thank you for adding your personal touch to the Horizon Campus tree. May your holidays be restful and memorable.',
  'Merry Christmas and Happy New Year, {name}. May every step you take at Horizon Campus lead you closer to your ambitions.'
]) as w
where not exists (select 1 from public.wishes limit 1);

-- 4. MODERATION LOG TABLE (Private to Admin)
create table if not exists public.moderation_log (
  id bigint generated always as identity primary key,
  student_name text,
  note text,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.moderation_log enable row level security;

-- 5. SERVER-SIDE CONTENT MODERATION + MAX-3-PER-DEVICE TRIGGER
create or replace function public.validate_ornament_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  combined text;
  existing_count int;
  banned_regex text := '\m(fuck|shit|bitch|asshole|bastard|dick|pussy|cunt|whore|slut|faggot|retard|nigger|nigga|bullshit|motherfucker|wtf|stfu|porn|nude|suicide|bomb|terror|murder|rape|huththa|pakaya|ponnaya|balla|wesige|kariya|paka|stupid|idiot|moron|loser|trash|sucks|hate)\M';
begin
  -- Enforce max 3 ornaments per student device securely on the database!
  select count(*) into existing_count
  from public.ornaments
  where device_id = new.device_id;

  if existing_count >= 3 then
    raise exception 'MAX_LIMIT: You have already placed 3 ornaments on the tree.';
  end if;

  -- Normalize text for moderation check
  combined := lower(coalesce(new.student_name, '') || ' ' || coalesce(new.note, '') || ' ' || coalesce(new.config->>'initials', ''));
  combined := translate(combined, '@431!0$57', 'aaeiiisst');

  -- Block spam URLs
  if combined ~* '(https?://|www\.|\.com|\.xyz|t\.me|telegram)' then
    insert into public.moderation_log (student_name, note, reason)
    values (new.student_name, new.note, 'External link blocked');
    raise exception 'MODERATION_BLOCKED: External links are not permitted on ornaments.';
  end if;

  -- Block profanity, abuse, or hostile wording
  if combined ~* banned_regex then
    insert into public.moderation_log (student_name, note, reason)
    values (new.student_name, new.note, 'Inappropriate or negative wording blocked');
    raise exception 'MODERATION_BLOCKED: Please keep your name and holiday message warm and respectful.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_ornament_insert on public.ornaments;
create trigger trg_validate_ornament_insert
before insert on public.ornaments
for each row
execute function public.validate_ornament_insert();

-- 6. ROW-LEVEL SECURITY & ROLE GRANTS (Public Read + Moderated Public Insert)
grant usage on schema public to anon, authenticated;
grant select, insert on public.ornaments to anon, authenticated;
grant select on public.wishes to anon, authenticated;

alter table public.ornaments enable row level security;
alter table public.wishes enable row level security;

drop policy if exists "Public can view ornaments" on public.ornaments;
create policy "Public can view ornaments"
  on public.ornaments for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can insert moderated ornaments" on public.ornaments;
create policy "Public can insert moderated ornaments"
  on public.ornaments for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public can view wishes" on public.wishes;
create policy "Public can view wishes"
  on public.wishes for select
  to anon, authenticated
  using (true);

-- 7. PIN-PROTECTED ADMIN RPC FUNCTIONS (Delete Decor, Clear All, Manage Wishes, View Mod Log)

create or replace function public.check_admin_pin(pin_input text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  real_pin text;
begin
  select value into real_pin from public.admin_settings where key = 'admin_pin';
  return (pin_input is not null and pin_input = real_pin);
end;
$$;

create or replace function public.admin_delete_ornament(pin_input text, target_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_pin(pin_input) then
    raise exception 'UNAUTHORIZED: Invalid admin PIN';
  end if;
  delete from public.ornaments where id = target_id;
  return true;
end;
$$;

create or replace function public.admin_clear_all_ornaments(pin_input text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_pin(pin_input) then
    raise exception 'UNAUTHORIZED: Invalid admin PIN';
  end if;
  delete from public.ornaments where true;
  return true;
end;
$$;

create or replace function public.admin_add_wish(pin_input text, wish_text text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id bigint;
begin
  if not public.check_admin_pin(pin_input) then
    raise exception 'UNAUTHORIZED: Invalid admin PIN';
  end if;
  insert into public.wishes (text) values (trim(wish_text)) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.admin_delete_wish(pin_input text, target_wish_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_pin(pin_input) then
    raise exception 'UNAUTHORIZED: Invalid admin PIN';
  end if;
  delete from public.wishes where id = target_wish_id;
  return true;
end;
$$;

create or replace function public.admin_get_moderation_log(pin_input text)
returns table(logged_at timestamptz, student_name text, note text, reason text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_pin(pin_input) then
    raise exception 'UNAUTHORIZED: Invalid admin PIN';
  end if;
  return query
    select m.created_at as logged_at, m.student_name, m.note, m.reason
    from public.moderation_log m
    order by m.created_at desc
    limit 100;
end;
$$;

-- Grant execute on safe RPCs to public anon key (protected internally by admin_pin check!)
grant execute on function public.check_admin_pin(text) to anon, authenticated;
grant execute on function public.admin_delete_ornament(text, text) to anon, authenticated;
grant execute on function public.admin_clear_all_ornaments(text) to anon, authenticated;
grant execute on function public.admin_add_wish(text, text) to anon, authenticated;
grant execute on function public.admin_delete_wish(text, bigint) to anon, authenticated;
grant execute on function public.admin_get_moderation_log(text) to anon, authenticated;
