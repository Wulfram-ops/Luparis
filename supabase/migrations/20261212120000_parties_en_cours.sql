-- Luparis — the game in progress of a campaign (WEB-005, Fred 12 December 2026).
--
-- « I open a game, I choose the campaign, and my players join it without exchanging links. »
-- The GM who opens a game for a campaign writes its connection code here; the members of that campaign
-- (and nobody else) read it and see « Fred has opened Tyranny, join ». The rules:
--   * one game at a time per campaign (the primary key); a second GM who opens one takes the row over;
--   * only a GM of the campaign (or an owner) writes it, always under their own id (host), never for an
--     archived campaign;
--   * only members of the campaign (and owners) read it;
--   * the database stamps seen_at itself (the GM's page refreshes it every 45 s while the game is open):
--     live_games_now() returns only the games seen in the last two minutes, so a GM who closes their tab
--     without « Close the game » stops being listed on their own.
-- The code is the same six characters as before; joining by code or link still works.

create table if not exists public.live_games (
  campaign_id uuid primary key references public.campaigns (id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),
  host uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create or replace function public.touch_live_game() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.seen_at := now();
  if tg_op = 'INSERT' or new.code is distinct from old.code or new.host is distinct from old.host then
    new.started_at := now();
  else
    new.started_at := old.started_at;
  end if;
  return new;
end $$;

drop trigger if exists live_games_touch on public.live_games;
create trigger live_games_touch before insert or update on public.live_games
  for each row execute function public.touch_live_game();

alter table public.live_games enable row level security;
revoke all on public.live_games from anon;
grant select, insert, update, delete on public.live_games to authenticated;

drop policy if exists live_games_read on public.live_games;
create policy live_games_read on public.live_games for select to authenticated
  using (public.is_member(campaign_id) or public.is_owner());
drop policy if exists live_games_insert on public.live_games;
create policy live_games_insert on public.live_games for insert to authenticated
  with check (
    host = auth.uid()
    and (public.is_gm(campaign_id) or public.is_owner())
    and not exists (select 1 from public.campaigns c where c.id = campaign_id and c.archived)
  );
drop policy if exists live_games_update on public.live_games;
create policy live_games_update on public.live_games for update to authenticated
  using (public.is_gm(campaign_id) or public.is_owner())
  with check (
    host = auth.uid()
    and (public.is_gm(campaign_id) or public.is_owner())
    and not exists (select 1 from public.campaigns c where c.id = campaign_id and c.archived)
  );
drop policy if exists live_games_delete on public.live_games;
create policy live_games_delete on public.live_games for delete to authenticated
  using (host = auth.uid() or public.is_gm(campaign_id) or public.is_owner());

-- The games open now in my campaigns (row level security applies: security invoker).
create or replace function public.live_games_now()
returns table (campaign_id uuid, code text, host uuid, started_at timestamptz)
language sql stable security invoker set search_path = public, pg_temp as $$
  select g.campaign_id, g.code, g.host, g.started_at from public.live_games g
  where g.seen_at > now() - interval '2 minutes'
  order by g.started_at desc;
$$;

revoke execute on function public.live_games_now() from public, anon;
grant execute on function public.live_games_now() to authenticated;
