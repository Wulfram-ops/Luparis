-- WEB-027, step 1 (docs/architecture-mcp.md §4.1, §4.2, §6): foundations for a future MCP server.
-- Decided by Fred on 17 December 2026. Nothing here changes what the site does today:
--   * roles: Luparis owner (table owners) > campaign owner (campaigns.owner_id, new) > campaign GM > player.
--     A campaign owner manages their campaign and its members; only the Luparis owner touches the global
--     canon and creates or deletes campaigns. Today every campaign is Fred's, so nobody gains a right.
--   * who acts: a human, or an AI application acting for them (OAuth client_id in the token).
--   * audit_log: every change of the tables it watches, with its author, written only by a trigger.
--   * reveals: what is shown to the players of a campaign (or of one group), kept apart from whether
--     a content is validated or canon. An AI never reveals anything (refused here).

-- ---- campaign owner
alter table public.campaigns add column if not exists owner_id uuid references auth.users (id) on delete set null;
alter table public.campaigns alter column owner_id set default auth.uid();
update public.campaigns set owner_id = created_by where owner_id is null;

create or replace function public.is_campaign_owner(c uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select c is not null and (
    public.is_owner() or exists (select 1 from public.campaigns where id = c and owner_id = auth.uid())
  );
$$;
-- the reference world, the official canon and rules: the Luparis owner only, never a campaign GM
create or replace function public.can_edit_global() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_owner();
$$;

-- ---- who acts: the OAuth client of the token (an AI application) or nobody (the site itself)
create or replace function public.request_client() returns text
language sql stable set search_path = public, pg_temp as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'client_id', '');
$$;
create or replace function public.request_is_ai() returns boolean
language sql stable set search_path = public, pg_temp as $$
  select public.request_client() <> '';
$$;

-- a campaign owner renames or archives their campaign; only the Luparis owner gives it to someone else
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.owner_id is distinct from old.owner_id and not public.is_owner() then
    raise exception 'only the Luparis owner changes the owner of a campaign';
  end if;
  if new.created_by is distinct from old.created_by then
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;
drop trigger if exists campaigns_guard on public.campaigns;
create trigger campaigns_guard before update on public.campaigns
  for each row execute function public.guard_campaign();

drop policy if exists campaigns_update on public.campaigns;
create policy campaigns_update on public.campaigns for update to authenticated
  using (public.is_campaign_owner(id)) with check (public.is_campaign_owner(id));
drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated
  with check (public.is_campaign_owner(campaign_id));
drop policy if exists members_update on public.members;
create policy members_update on public.members for update to authenticated
  using (public.is_campaign_owner(campaign_id)) with check (public.is_campaign_owner(campaign_id));
drop policy if exists members_delete on public.members;
create policy members_delete on public.members for delete to authenticated
  using (public.is_campaign_owner(campaign_id) or user_id = auth.uid());

-- ---- audit log
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  actor text not null check (actor in ('humain', 'ia')),
  client_id text not null default '',
  campaign_id uuid,
  entity text not null,
  entity_id text,
  op text not null check (op in ('insert', 'update', 'delete')),
  before jsonb,
  after jsonb
);
create index if not exists audit_log_campaign on public.audit_log (campaign_id, at desc);
create index if not exists audit_log_entity on public.audit_log (entity, entity_id, at desc);

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  n jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  r jsonb := coalesce(n, o);
  camp uuid := case when tg_table_name = 'campaigns' then (r ->> 'id')::uuid else (r ->> 'campaign_id')::uuid end;
begin
  insert into public.audit_log (actor, client_id, campaign_id, entity, entity_id, op, before, after)
  values (case when public.request_is_ai() then 'ia' else 'humain' end, public.request_client(), camp,
          tg_table_name, r ->> 'id', lower(tg_op), o, n);
  return null;
end;
$$;

alter table public.audit_log enable row level security;
drop policy if exists audit_read on public.audit_log;
create policy audit_read on public.audit_log for select to authenticated
  using (public.is_owner() or (campaign_id is not null and (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id))));
revoke all on public.audit_log from public, anon, authenticated;
grant select on public.audit_log to authenticated;

-- small tables are watched now; the online content of the next steps (lore, prep notes, scenes…) will be too.
-- The characters are not: their sheet is saved often and is large.
drop trigger if exists campaigns_audit on public.campaigns;
create trigger campaigns_audit after insert or update or delete on public.campaigns
  for each row execute function public.audit_row();
drop trigger if exists members_audit on public.members;
create trigger members_audit after insert or update or delete on public.members
  for each row execute function public.audit_row();

-- ---- reveals: what the players of a campaign (or of one of its groups) may see
create table if not exists public.reveals (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity ~ '^[a-z_]{1,40}$'),
  entity_id uuid not null,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  group_id text not null default '' check (char_length(group_id) <= 40),
  revealed_by uuid default auth.uid() references auth.users (id) on delete set null,
  revealed_at timestamptz not null default now(),
  unique (entity, entity_id, campaign_id, group_id)
);
alter table public.reveals enable row level security;
drop policy if exists reveals_read on public.reveals;
create policy reveals_read on public.reveals for select to authenticated
  using (public.is_member(campaign_id) or public.is_owner());
drop policy if exists reveals_insert on public.reveals;
create policy reveals_insert on public.reveals for insert to authenticated
  with check ((public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id)) and not public.request_is_ai()
              and revealed_by = auth.uid());
drop policy if exists reveals_delete on public.reveals;
create policy reveals_delete on public.reveals for delete to authenticated
  using ((public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id)) and not public.request_is_ai());
revoke all on public.reveals from public, anon, authenticated;
grant select, insert, delete on public.reveals to authenticated;
drop trigger if exists reveals_audit on public.reveals;
create trigger reveals_audit after insert or delete on public.reveals
  for each row execute function public.audit_row();

revoke execute on function public.is_campaign_owner(uuid), public.can_edit_global(), public.request_client(),
  public.request_is_ai() from public, anon;
grant execute on function public.is_campaign_owner(uuid), public.can_edit_global(), public.request_client(),
  public.request_is_ai() to authenticated;
revoke execute on function public.audit_row(), public.guard_campaign() from public, anon, authenticated;
