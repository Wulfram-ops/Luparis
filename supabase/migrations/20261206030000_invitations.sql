-- Luparis — invitations to a campaign (ROADMAP §1.4, lot E). 6 December 2026.
--
-- The owner (Fred) invites someone to a campaign with a link: https://luparis.fr/?invite=<token>.
-- Whoever opens it, signed in, becomes a member with the role written in the invitation. The rules:
--   * only an owner creates, reads or revokes invitations (RLS below);
--   * a link works once, for 14 days, and never for an archived campaign;
--   * accepting goes through accept_invite() only: nobody writes public.members except an owner;
--   * accepting never lowers a role (a GM stays GM if a player link is opened again).
-- Inviting "by e-mail" is the owner sending that link: the site cannot look accounts up by address.

create table if not exists public.invites (
  -- two random UUIDs (v4) without dashes: 244 random bits, no extension needed
  token text primary key default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  role text not null default 'player' check (role in ('gm', 'player')),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);
create index if not exists invites_campaign_idx on public.invites (campaign_id);

alter table public.invites enable row level security;
revoke all on public.invites from anon;
grant select, insert, delete on public.invites to authenticated;

drop policy if exists invites_read on public.invites;
create policy invites_read on public.invites for select to authenticated using (public.is_owner());
drop policy if exists invites_insert on public.invites;
create policy invites_insert on public.invites for insert to authenticated
  with check (public.is_owner() and used_by is null and used_at is null);
drop policy if exists invites_delete on public.invites;
create policy invites_delete on public.invites for delete to authenticated using (public.is_owner());
-- no update policy: an invitation is used through accept_invite() only

-- Join the campaign of an invitation. Returns the campaign id; raises when the link is unknown, used,
-- expired, or for an archived campaign.
create or replace function public.accept_invite(t text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  inv public.invites%rowtype;
begin
  if me is null then
    raise exception 'sign in to accept an invitation';
  end if;
  select * into inv from public.invites where token = t for update;
  if not found or inv.used_at is not null or inv.expires_at < now() then
    raise exception 'this invitation is unknown, used or expired';
  end if;
  if exists (select 1 from public.campaigns where id = inv.campaign_id and archived) then
    raise exception 'this campaign is archived';
  end if;
  insert into public.members (campaign_id, user_id, role) values (inv.campaign_id, me, inv.role)
  on conflict (campaign_id, user_id) do update
    set role = case when public.members.role = 'gm' then 'gm' else excluded.role end;
  update public.invites set used_by = me, used_at = now() where token = t;
  return inv.campaign_id;
end $$;

revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;
