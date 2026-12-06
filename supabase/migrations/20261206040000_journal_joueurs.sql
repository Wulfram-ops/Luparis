-- Luparis — the players' shared journal (WEB-022). Decided by Fred on 6 December 2026: like a wiki, every
-- member of a campaign adds, edits and deletes every note of that campaign, with a history to go back.
--   * members of the campaign only (players and GMs), checked by the database (RLS), never anyone else;
--   * every change keeps the previous version in journal_history (written by a trigger, never by the site);
--   * deleting is a soft delete (deleted_at): any member restores the note from the bin; only an owner
--     removes a note for good;
--   * this is the PLAYERS' journal: the GM's private journal and GM notes stay where they are.

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 20000),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  rev integer not null default 0
);
create index if not exists journal_campaign_idx on public.journal_entries (campaign_id, updated_at desc);

create table if not exists public.journal_history (
  id bigint generated always as identity primary key,
  entry_id uuid not null references public.journal_entries (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  title text not null,
  body text not null,
  deleted_at timestamptz,
  edited_by uuid references auth.users (id) on delete set null,
  edited_at timestamptz not null
);
create index if not exists journal_history_entry_idx on public.journal_history (entry_id, id desc);

-- before each change: keep the old version, stamp who and when, move the revision on;
-- a note never changes campaign, author or creation date
create or replace function public.journal_keep() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.campaign_id is distinct from old.campaign_id or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'a note stays in its campaign, with its author';
  end if;
  insert into public.journal_history (entry_id, campaign_id, title, body, deleted_at, edited_by, edited_at)
  values (old.id, old.campaign_id, old.title, old.body, old.deleted_at, old.updated_by, old.updated_at);
  -- at most 50 versions per note
  delete from public.journal_history where entry_id = old.id and id not in (
    select id from public.journal_history where entry_id = old.id order by id desc limit 50);
  new.rev := old.rev + 1;
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), old.updated_by);
  return new;
end $$;
-- a new note: the author and the dates are the database's
create or replace function public.journal_new() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.created_by := coalesce(auth.uid(), new.created_by);
  new.updated_by := new.created_by;
  new.created_at := now();
  new.updated_at := now();
  new.rev := 0;
  new.deleted_at := null;
  return new;
end $$;
drop trigger if exists journal_entries_keep on public.journal_entries;
create trigger journal_entries_keep before update on public.journal_entries
  for each row execute function public.journal_keep();
drop trigger if exists journal_entries_new on public.journal_entries;
create trigger journal_entries_new before insert on public.journal_entries
  for each row execute function public.journal_new();

alter table public.journal_entries enable row level security;
alter table public.journal_history enable row level security;
revoke all on public.journal_entries, public.journal_history from anon;
grant select, insert, update, delete on public.journal_entries to authenticated;
grant select on public.journal_history to authenticated;

drop policy if exists journal_read on public.journal_entries;
create policy journal_read on public.journal_entries for select to authenticated
  using (public.is_member(campaign_id));
drop policy if exists journal_insert on public.journal_entries;
create policy journal_insert on public.journal_entries for insert to authenticated
  with check (public.is_member(campaign_id));
drop policy if exists journal_update on public.journal_entries;
create policy journal_update on public.journal_entries for update to authenticated
  using (public.is_member(campaign_id)) with check (public.is_member(campaign_id));
drop policy if exists journal_delete on public.journal_entries;
create policy journal_delete on public.journal_entries for delete to authenticated using (public.is_owner());

drop policy if exists journal_history_read on public.journal_history;
create policy journal_history_read on public.journal_history for select to authenticated
  using (public.is_member(campaign_id));
-- no insert, update or delete policy on the history: only the trigger writes it
