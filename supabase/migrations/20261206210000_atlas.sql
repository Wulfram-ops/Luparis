-- WEB-018: private campaign atlas. Do not copy these rows into public world assets.
create table public.atlas_towns (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  burg_id text not null check (burg_id ~ '^[A-Za-z0-9_-]{1,48}$'),
  lore text not null default '' check (char_length(lore) <= 12000),
  revealed boolean not null default false,
  image text not null check (
    char_length(image) between 32 and 4200000 and
    image ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'
  ),
  unique (campaign_id, burg_id),
  unique (campaign_id,id)
);
create table public.atlas_points (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  town_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  lore text not null default '' check (char_length(lore) <= 12000),
  x real not null check (x between 0 and 1),
  y real not null check (y between 0 and 1),
  revealed boolean not null default false,
  image text check (
    image is null or (char_length(image) between 32 and 4200000 and
    image ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$')
  ),
  foreign key (campaign_id,town_id) references public.atlas_towns(campaign_id,id) on delete cascade
);
create index atlas_points_campaign_town on public.atlas_points(campaign_id,town_id);
alter table public.atlas_towns enable row level security;
alter table public.atlas_points enable row level security;
revoke all on public.atlas_towns, public.atlas_points from public, anon, authenticated;
grant select, insert on public.atlas_towns, public.atlas_points to authenticated;
grant update (lore, revealed, image) on public.atlas_towns to authenticated;
grant update (title, lore, x, y, revealed, image) on public.atlas_points to authenticated;

create policy atlas_towns_read on public.atlas_towns for select to authenticated
  using (public.is_gm(campaign_id) or (revealed and public.is_member(campaign_id)));
create policy atlas_towns_add on public.atlas_towns for insert to authenticated with check (public.is_gm(campaign_id));
create policy atlas_towns_edit on public.atlas_towns for update to authenticated
  using (public.is_gm(campaign_id)) with check (public.is_gm(campaign_id));

create policy atlas_points_read on public.atlas_points for select to authenticated
  using (public.is_gm(campaign_id) or (
    revealed and public.is_member(campaign_id) and exists (
      select 1 from public.atlas_towns town
      where town.campaign_id = atlas_points.campaign_id and town.id = atlas_points.town_id and town.revealed
    )
  ));
create policy atlas_points_add on public.atlas_points for insert to authenticated with check (public.is_gm(campaign_id));
create policy atlas_points_edit on public.atlas_points for update to authenticated
  using (public.is_gm(campaign_id)) with check (public.is_gm(campaign_id));
