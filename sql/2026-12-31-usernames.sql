-- Usernames. Optional, so existing members keep working without one.
-- Lowercase only, which is what makes the plain unique index case-safe.
alter table public.profiles add column if not exists username text;

alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format
  check (username is null or username ~ '^[a-z0-9_]{3,20}$');

create unique index if not exists profiles_username_idx on public.profiles (username);
