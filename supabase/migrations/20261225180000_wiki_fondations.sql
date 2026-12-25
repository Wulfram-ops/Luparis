-- Luparis — encyclopedia, canon and prep notes online: the foundations (WEB-027 steps 2 to 5, WEB-021).
-- Decided by Fred on 25 December 2026. Needs 20261222120000_fondations_mcp.sql (roles, audit log, reveals).
--
-- Three independent dimensions on each article:
--   review   brouillon | a_verifier | valide                        the editorial state
--   nature   canon | mythe | croyance | rumeur | hypothese          what kind of knowledge it is
--   who sees proprietaire | mj | (campagne | groupe) | public
--            « audience » holds the base level (proprietaire, mj, public); « campagne » and « groupe » are
--            rows of public.reveals, one per campaign or group, so that a secret canon article may be
--            revealed to one group without any other campaign learning that it exists.
-- Rules, all enforced here:
--   * closed by default: a new global article is a draft only its owner sees; players only ever read what
--     is validated AND public or revealed to them;
--   * the global canon is the Luparis owner's; a campaign's articles are its GMs' and its owner's;
--   * nobody writes a table directly: every write goes through a function below, which checks the right,
--     the revision that was read (optimistic lock) and keeps the previous version;
--   * an AI (OAuth client_id in the token) sees nothing until its user grants it (ai_grants), creates
--     drafts only, changes only its own drafts, otherwise proposes; it never validates, never declares
--     canon, never reveals, never deletes, and cannot use the other tables of the site;
--   * a player reads the text only: neither its nature (a revealed rumour must not say it is one)
--     nor its audience, tags or former names;
--   * nothing is destroyed: deleting is a bin, an import can be undone.
-- Error codes: PT403 refused, PT404 unknown or not visible (never said which), PT409 changed meanwhile.

-- ------------------------------------------------------------------------------------------ AI access
create table public.ai_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id text not null check (char_length(client_id) between 1 and 200),
  label text not null default '' check (char_length(label) <= 80),
  campaign_id uuid references public.campaigns (id) on delete cascade, -- null: the global encyclopedia
  lore_read boolean not null default false,
  lore_write boolean not null default false,
  notes_read boolean not null default false,
  notes_write boolean not null default false,
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, client_id, campaign_id)
);

-- true for a human; for an AI, only what its user granted it, campaign by campaign
create function public.ai_may(p_campaign uuid, p_right text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select not public.request_is_ai() or exists (
    select 1 from public.ai_grants g
    where g.user_id = auth.uid() and g.client_id = public.request_client()
      and g.campaign_id is not distinct from p_campaign
      and case p_right when 'lore_read' then g.lore_read when 'lore_write' then g.lore_write
                       when 'notes_read' then g.notes_read when 'notes_write' then g.notes_write else false end
  );
$$;

-- ------------------------------------------------------------------------------------------ groups
create table public.campaign_groups (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (id, campaign_id)
);
create index campaign_groups_campaign on public.campaign_groups (campaign_id);
-- someone who leaves the campaign leaves its groups (foreign key on members)
create table public.campaign_group_members (
  group_id uuid not null,
  campaign_id uuid not null,
  user_id uuid not null,
  primary key (group_id, user_id),
  foreign key (group_id, campaign_id) references public.campaign_groups (id, campaign_id) on delete cascade,
  foreign key (campaign_id, user_id) references public.members (campaign_id, user_id) on delete cascade
);
create index campaign_group_members_user on public.campaign_group_members (user_id);
create index campaign_group_members_member on public.campaign_group_members (campaign_id, user_id);

-- ------------------------------------------------------------------------------------------ text helpers
-- a title as links compare it: case, accents and double spaces aside (same rule as loreKey() on the site)
create function public.lore_key(t text) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select regexp_replace(btrim(translate(lower(coalesce(t, '')),
    'àáâãäåāăąçćĉċčďèéêëēĕėęěìíîïĩīĭįñńņňòóôõöōŏőùúûüũūŭůűųýÿŷ',
    'aaaaaaaaacccccdeeeeeeeeeiiiiiiiinnnnoooooooouuuuuuuuuuyyy')), '\s+', ' ', 'g');
$$;
-- brainstorms and drop boxes are never canon, whatever the file says
create function public.lore_is_brainstorm(p text) returns boolean
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select public.lore_key(p) ~ '(brainstorm|boite[ _-]?de[ _-]?depot|archive|transcript|wispr|handoff|a[ _-]trier|brouillon)';
$$;

-- ------------------------------------------------------------------------------------------ tables
create table public.lore_articles (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns (id) on delete restrict, -- null: the world of Luparis itself
  folder text not null default '' check (char_length(folder) <= 300),
  title text not null check (char_length(btrim(title)) between 1 and 160 and title !~ '[\[\]|\n\r]'),
  aliases text[] not null default '{}' check (cardinality(aliases) <= 30),
  summary text not null default '' check (char_length(summary) <= 1000),
  body text not null default '' check (char_length(body) <= 200000),
  kind text not null default 'autre' check (kind in ('lieu', 'personnage', 'faction', 'peuple', 'divinite',
    'evenement', 'ecole', 'creature', 'objet', 'regle', 'autre')),
  tags text[] not null default '{}' check (cardinality(tags) <= 30),
  review text not null default 'brouillon' check (review in ('brouillon', 'a_verifier', 'valide')),
  nature text not null default 'hypothese' check (nature in ('canon', 'mythe', 'croyance', 'rumeur', 'hypothese')),
  audience text not null default 'proprietaire' check (audience in ('proprietaire', 'mj', 'public')),
  rev integer not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  created_actor text not null default 'humain' check (created_actor in ('humain', 'ia')),
  created_client text not null default '',
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  actor text not null default 'humain' check (actor in ('humain', 'ia')),
  client_id text not null default '',
  deleted_at timestamptz,
  search tsvector generated always as (
    setweight(to_tsvector('simple'::regconfig, public.lore_key(title)), 'A') ||
    setweight(to_tsvector('simple'::regconfig, public.lore_key(summary)), 'B') ||
    setweight(to_tsvector('simple'::regconfig, public.lore_key(body)), 'C')) stored
);
create index lore_articles_campaign on public.lore_articles (campaign_id);
create index lore_articles_title on public.lore_articles (public.lore_key(title));
create index lore_articles_search on public.lore_articles using gin (search);

-- every version, the current one included (written by a trigger only)
create table public.lore_revisions (
  article_id uuid not null references public.lore_articles (id) on delete cascade,
  rev integer not null,
  campaign_id uuid,
  folder text not null, title text not null, aliases text[] not null, summary text not null, body text not null,
  kind text not null, tags text[] not null,
  review text not null, nature text not null, audience text not null, deleted_at timestamptz,
  edited_by uuid references auth.users (id) on delete set null,
  edited_at timestamptz not null,
  actor text not null,
  client_id text not null,
  primary key (article_id, rev)
);

-- the [[links]] of the current text, by name: a link to a page nobody wrote yet is kept, and a reader is
-- never told whether an unseen page exists
create table public.lore_links (
  from_id uuid not null references public.lore_articles (id) on delete cascade,
  to_key text not null,
  name text not null,
  primary key (from_id, to_key)
);
create index lore_links_to on public.lore_links (to_key);

create table public.lore_proposals (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.lore_articles (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete cascade,
  base_rev integer not null,
  patch jsonb not null check (jsonb_typeof(patch) = 'object'),
  reason text not null default '' check (char_length(reason) <= 1000),
  status text not null default 'ouverte' check (status in ('ouverte', 'acceptee', 'refusee')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  actor text not null, client_id text not null,
  decided_by uuid references auth.users (id) on delete set null, decided_at timestamptz,
  note text not null default '' check (char_length(note) <= 1000)
);
create index lore_proposals_article on public.lore_proposals (article_id, status);

create table public.lore_imports (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns (id) on delete cascade,
  label text not null default '' check (char_length(label) <= 200),
  backup_sha256 text not null default '' check (backup_sha256 ~ '^([0-9a-f]{64})?$'),
  status text not null default 'en_cours' check (status in ('en_cours', 'verifie', 'annule')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  actor text not null, client_id text not null,
  finished_at timestamptz
);
-- where an article comes from: path, fingerprint, front matter and the file exactly as it was
create table public.lore_sources (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.lore_articles (id) on delete cascade,
  import_id uuid not null references public.lore_imports (id) on delete cascade,
  campaign_id uuid,
  mode text not null check (mode in ('create', 'update')),
  article_rev integer not null, -- the revision this import wrote
  path text not null check (char_length(path) between 1 and 500),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  body_sha256 text not null check (body_sha256 ~ '^[0-9a-f]{64}$'),
  raw text not null check (char_length(raw) <= 300000),
  meta jsonb not null default '{}' check (jsonb_typeof(meta) = 'object' and octet_length(meta::text) <= 20000),
  created_at timestamptz not null default now()
);
create index lore_sources_article on public.lore_sources (article_id);
create index lore_sources_import on public.lore_sources (import_id);
create index lore_sources_sha on public.lore_sources (sha256);

-- the GMs' prep notes: read by the GMs of the campaign (being an owner is not enough, as for gm_notes)
create table public.prep_notes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 200000),
  review text not null default 'brouillon' check (review in ('brouillon', 'a_verifier', 'valide')),
  rev integer not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  created_actor text not null, created_client text not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  actor text not null, client_id text not null,
  deleted_at timestamptz
);
create index prep_notes_campaign on public.prep_notes (campaign_id, updated_at desc);
create table public.prep_note_revisions (
  note_id uuid not null references public.prep_notes (id) on delete cascade,
  rev integer not null,
  title text not null, body text not null, review text not null, deleted_at timestamptz,
  edited_by uuid references auth.users (id) on delete set null, edited_at timestamptz not null,
  actor text not null, client_id text not null,
  primary key (note_id, rev)
);

-- ------------------------------------------------------------------------------------------ who may
create function public.is_any_gm() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.members m join public.campaigns c on c.id = m.campaign_id
                 where m.user_id = auth.uid() and m.role = 'gm' and not c.archived);
$$;
create function public.lore_admin(p_campaign uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select case when p_campaign is null then public.can_edit_global() else public.is_campaign_owner(p_campaign) end;
$$;
create function public.lore_writer(p_campaign uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.lore_admin(p_campaign) or public.is_gm(p_campaign);
$$;
-- revealed to me: a campaign I am in, or one of my groups; the GMs of that campaign see it too
create function public.lore_revealed(p_id uuid, p_campaign uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.reveals r
    where r.entity = 'lore_articles' and r.entity_id = p_id
      and (p_campaign is null or r.campaign_id = p_campaign)
      and public.is_member(r.campaign_id)
      and (r.group_id = '' or public.is_gm(r.campaign_id) or exists (
        select 1 from public.campaign_group_members g
        where g.group_id::text = r.group_id and g.campaign_id = r.campaign_id and g.user_id = auth.uid()))
  );
$$;
create function public.lore_visible(p_id uuid, p_campaign uuid, p_review text, p_audience text, p_deleted timestamptz)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and public.ai_may(p_campaign, 'lore_read') and coalesce(
    public.lore_admin(p_campaign)
    or (p_campaign is not null and p_audience in ('mj', 'public') and public.is_gm(p_campaign))
    or (p_deleted is null and p_review = 'valide' and (
      p_audience = 'public'
      or (p_campaign is null and p_audience = 'mj' and public.is_any_gm())
      or public.lore_revealed(p_id, p_campaign))), false);
$$;

-- what only the GMs' side may know of an article they read: its nature, audience, tags, other names, author
create function public.lore_inside(p_id uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select jsonb_build_object('nature', a.nature, 'audience', a.audience, 'tags', a.tags, 'aliases', a.aliases, 'actor', a.actor, 'client_id', a.client_id,
      'created_actor', a.created_actor, 'created_client', a.created_client, 'created_by', a.created_by, 'updated_by', a.updated_by)
    from public.lore_articles a
    where a.id = p_id and public.lore_visible(a.id, a.campaign_id, a.review, a.audience, a.deleted_at)
      and (public.lore_writer(a.campaign_id)
           or (a.audience in ('mj', 'public') and public.is_any_gm())
           or exists (select 1 from public.reveals r where r.entity = 'lore_articles' and r.entity_id = a.id and public.is_gm(r.campaign_id)))),
    jsonb_build_object('nature', null, 'audience', null, 'actor', null, 'tags', '[]'::jsonb, 'aliases', '[]'::jsonb));
$$;

-- ------------------------------------------------------------------------------------------ triggers
create function public.lore_stamp() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    if (new.created_by is null and old.created_by is not null) or (new.updated_by is null and old.updated_by is not null) then
      return new; -- an account was deleted: its name goes, the text and its history stay
    end if;
    if new.id <> old.id or new.campaign_id is distinct from old.campaign_id then
      raise exception 'an article stays in its world or campaign' using errcode = 'PT403';
    end if;
    new.rev := old.rev + 1;
    new.created_by := old.created_by; new.created_at := old.created_at;
    new.created_actor := old.created_actor; new.created_client := old.created_client;
    -- a renamed page keeps its old name as an alias, so the links to it still work
    if public.lore_key(new.title) <> public.lore_key(old.title) and not (old.title = any (new.aliases))
       and cardinality(new.aliases) < 30 then
      new.aliases := new.aliases || old.title;
    end if;
  else
    new.rev := 1;
    new.created_by := auth.uid(); new.created_at := now();
    new.created_actor := case when public.request_is_ai() then 'ia' else 'humain' end;
    new.created_client := public.request_client();
  end if;
  new.updated_by := auth.uid(); new.updated_at := now();
  new.actor := case when public.request_is_ai() then 'ia' else 'humain' end;
  new.client_id := public.request_client();
  return new;
end $$;
create trigger lore_articles_stamp before insert or update on public.lore_articles
  for each row execute function public.lore_stamp();

create function public.lore_keep() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and new.rev = old.rev then
    return null;
  end if;
  insert into public.lore_revisions (article_id, rev, campaign_id, folder, title, aliases, summary, body, kind, tags,
    review, nature, audience, deleted_at, edited_by, edited_at, actor, client_id)
  values (new.id, new.rev, new.campaign_id, new.folder, new.title, new.aliases, new.summary, new.body, new.kind,
    new.tags, new.review, new.nature, new.audience, new.deleted_at, new.updated_by, new.updated_at, new.actor, new.client_id);
  if tg_op = 'INSERT' or new.body <> old.body then
    delete from public.lore_links where from_id = new.id;
    insert into public.lore_links (from_id, to_key, name)
    select new.id, public.lore_key(m[1]), min(btrim(m[1]))
    from regexp_matches(new.body, '\[\[([^\]|\n#]+)(?:#[^\]|\n]*)?(?:\|[^\]\n]*)?\]\]', 'g') m
    where char_length(btrim(m[1])) between 1 and 460
    group by public.lore_key(m[1]);
  end if;
  -- the audit log says who did what, never the text (it is in the revisions, with their own rules)
  insert into public.audit_log (actor, client_id, campaign_id, entity, entity_id, op, before, after)
  values (new.actor, new.client_id, new.campaign_id, 'lore_articles', new.id::text, lower(tg_op),
    case when tg_op = 'UPDATE' then jsonb_build_object('rev', old.rev, 'review', old.review, 'nature', old.nature,
      'audience', old.audience, 'deleted', old.deleted_at is not null) end,
    jsonb_build_object('rev', new.rev, 'review', new.review, 'nature', new.nature,
      'audience', new.audience, 'deleted', new.deleted_at is not null));
  return null;
end $$;
create trigger lore_articles_keep after insert or update on public.lore_articles
  for each row execute function public.lore_keep();

create function public.prep_stamp() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and ((new.created_by is null and old.created_by is not null)
     or (new.updated_by is null and old.updated_by is not null)) then
    return new; -- an account was deleted
  end if;
  new.actor := case when public.request_is_ai() then 'ia' else 'humain' end;
  new.client_id := public.request_client();
  new.updated_by := auth.uid(); new.updated_at := now();
  if tg_op = 'INSERT' then
    new.rev := 1; new.created_by := auth.uid(); new.created_at := now();
    new.created_actor := new.actor; new.created_client := new.client_id;
  else
    new.rev := old.rev + 1; new.campaign_id := old.campaign_id; new.created_by := old.created_by;
    new.created_at := old.created_at; new.created_actor := old.created_actor; new.created_client := old.created_client;
  end if;
  return new;
end $$;
create trigger prep_notes_stamp before insert or update on public.prep_notes
  for each row execute function public.prep_stamp();
create function public.prep_keep() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and new.rev = old.rev then
    return null;
  end if;
  insert into public.prep_note_revisions
  values (new.id, new.rev, new.title, new.body, new.review, new.deleted_at, new.updated_by, new.updated_at, new.actor, new.client_id);
  return null;
end $$;
create trigger prep_notes_keep after insert or update on public.prep_notes
  for each row execute function public.prep_keep();

-- a reveal names a validated article that its author may show, and a group of that very campaign;
-- one message for every refusal, so that it never tells whether a hidden article exists
create function public.reveals_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  a public.lore_articles;
begin
  if new.entity = 'lore_articles' then
    select * into a from public.lore_articles where id = new.entity_id;
  end if;
  if a.id is null or a.deleted_at is not null or a.review <> 'valide' or public.request_is_ai()
     or (a.campaign_id is not null and a.campaign_id <> new.campaign_id)
     or not (public.is_gm(new.campaign_id) or public.is_campaign_owner(new.campaign_id))
     or not (public.lore_admin(a.campaign_id)
             or (a.audience <> 'proprietaire' and public.lore_visible(a.id, a.campaign_id, a.review, a.audience, a.deleted_at))
             or exists (select 1 from public.reveals r where r.entity = 'lore_articles' and r.entity_id = a.id
                        and r.campaign_id = new.campaign_id))
     or (new.group_id <> '' and not exists (select 1 from public.campaign_groups g
                                            where g.id::text = new.group_id and g.campaign_id = new.campaign_id)) then
    raise exception 'nothing here can be revealed: a validated article you may show, to a campaign you run'
      using errcode = 'PT403';
  end if;
  new.revealed_by := auth.uid();
  new.revealed_at := now();
  return new;
end $$;
create trigger reveals_guard before insert on public.reveals for each row execute function public.reveals_guard();
create index reveals_entity on public.reveals (entity, entity_id);
create index reveals_campaign on public.reveals (campaign_id);

create function public.group_gone() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from public.reveals where campaign_id = old.campaign_id and group_id = old.id::text;
  return null;
end $$;
create trigger campaign_groups_gone after delete on public.campaign_groups
  for each row execute function public.group_gone();

-- accept_invite() and the members policies are for people: an AI changes nobody's role
create function public.members_no_ai() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.request_is_ai() then
    raise exception 'an AI does not change the members of a campaign' using errcode = 'PT403';
  end if;
  return coalesce(new, old);
end $$;
create trigger members_no_ai before insert or update or delete on public.members
  for each row execute function public.members_no_ai();

-- ------------------------------------------------------------------------------------------ row level security
alter table public.ai_grants enable row level security;
alter table public.campaign_groups enable row level security;
alter table public.campaign_group_members enable row level security;
alter table public.lore_articles enable row level security;
alter table public.lore_revisions enable row level security;
alter table public.lore_links enable row level security;
alter table public.lore_proposals enable row level security;
alter table public.lore_imports enable row level security;
alter table public.lore_sources enable row level security;
alter table public.prep_notes enable row level security;
alter table public.prep_note_revisions enable row level security;
revoke all on public.ai_grants, public.campaign_groups, public.campaign_group_members, public.lore_articles,
  public.lore_revisions, public.lore_links, public.lore_proposals, public.lore_imports, public.lore_sources,
  public.prep_notes, public.prep_note_revisions from public, anon, authenticated;
grant select, insert, update, delete on public.ai_grants to authenticated;
grant select, insert, delete on public.campaign_groups, public.campaign_group_members to authenticated;
grant update (name) on public.campaign_groups to authenticated;
-- read only: every write goes through the functions. The nature of an article, its audience, its tags, its other
-- (often former) names and who wrote it are not readable here: a player who reads a revealed rumour must not learn that it is one (lore_inside() below)
grant select (id, campaign_id, folder, title, summary, body, kind, review, rev, created_at, updated_at,
  deleted_at, search) on public.lore_articles to authenticated;
grant select on public.lore_revisions, public.lore_links, public.lore_proposals,
  public.lore_imports, public.lore_sources, public.prep_notes, public.prep_note_revisions to authenticated;

create policy ai_grants_own on public.ai_grants for all to authenticated
  using (user_id = auth.uid() and not public.request_is_ai())
  with check (user_id = auth.uid() and not public.request_is_ai()
              and (campaign_id is null or public.is_member(campaign_id) or public.is_campaign_owner(campaign_id)));

create function public.in_group(p_group uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.campaign_group_members where group_id = p_group and user_id = auth.uid());
$$;
create policy groups_read on public.campaign_groups for select to authenticated
  using (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id) or public.in_group(id));
create policy groups_add on public.campaign_groups for insert to authenticated
  with check (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id));
create policy groups_edit on public.campaign_groups for update to authenticated
  using (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id))
  with check (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id));
create policy groups_drop on public.campaign_groups for delete to authenticated
  using (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id));
create policy group_members_read on public.campaign_group_members for select to authenticated
  using (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id) or public.in_group(group_id));
create policy group_members_add on public.campaign_group_members for insert to authenticated
  with check (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id));
create policy group_members_drop on public.campaign_group_members for delete to authenticated
  using (public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id));

create policy lore_read on public.lore_articles for select to authenticated
  using (public.lore_visible(id, campaign_id, review, audience, deleted_at));
-- old versions may hold secrets: only those who write there, and never a version kept for the owner
create policy lore_revisions_read on public.lore_revisions for select to authenticated
  using (public.ai_may(campaign_id, 'lore_read') and (public.lore_admin(campaign_id)
         or (audience <> 'proprietaire' and public.lore_writer(campaign_id)
             and exists (select 1 from public.lore_articles a where a.id = article_id))));
create policy lore_links_read on public.lore_links for select to authenticated
  using (exists (select 1 from public.lore_articles a where a.id = from_id));
create policy lore_proposals_read on public.lore_proposals for select to authenticated
  using (public.ai_may(campaign_id, 'lore_read')
         and exists (select 1 from public.lore_articles a where a.id = article_id)
         and (created_by = auth.uid() or public.lore_writer(campaign_id)));
create policy lore_imports_read on public.lore_imports for select to authenticated
  using (public.ai_may(campaign_id, 'lore_read') and public.lore_writer(campaign_id)
         and (created_by = auth.uid() or public.lore_admin(campaign_id)));
-- the original file may say more than the article does today
create policy lore_sources_read on public.lore_sources for select to authenticated
  using (public.ai_may(campaign_id, 'lore_read') and public.lore_admin(campaign_id));

create policy prep_read on public.prep_notes for select to authenticated
  using (public.is_gm(campaign_id) and public.ai_may(campaign_id, 'notes_read'));
create policy prep_revisions_read on public.prep_note_revisions for select to authenticated
  using (exists (select 1 from public.prep_notes n where n.id = note_id));

-- a player learns only of the reveals made to them
drop policy if exists reveals_read on public.reveals;
create policy reveals_read on public.reveals for select to authenticated
  using (public.ai_may(campaign_id, 'lore_read') and (
    public.is_gm(campaign_id) or public.is_campaign_owner(campaign_id)
    or (public.is_member(campaign_id) and (group_id = '' or exists (
      select 1 from public.campaign_group_members g where g.group_id::text = reveals.group_id and g.user_id = auth.uid())))));
-- a GM does not learn from the log that an owner-only article exists
drop policy if exists audit_read on public.audit_log;
create policy audit_read on public.audit_log for select to authenticated
  using (public.is_owner() or (campaign_id is not null and (public.is_campaign_owner(campaign_id)
         or (public.is_gm(campaign_id) and (entity <> 'lore_articles'
             or (after ->> 'audience' <> 'proprietaire' and coalesce(before ->> 'audience', '') <> 'proprietaire'))))));

-- an AI has no business in the other tables: closed there, whatever its user may do
do $$
declare t text;
begin
  foreach t in array array['profiles', 'owners', 'members', 'characters', 'campaign_state', 'gm_notes', 'invites',
    'journal_entries', 'journal_history', 'atlas_towns', 'atlas_points', 'live_games', 'audit_log',
    'campaign_groups', 'campaign_group_members'] loop
    execute format('create policy %I on public.%I as restrictive for all to authenticated
      using (not public.request_is_ai()) with check (not public.request_is_ai())', t || '_no_ai', t);
  end loop;
end $$;
create policy campaigns_ai_read on public.campaigns as restrictive for select to authenticated
  using (not public.request_is_ai() or public.ai_may(id, 'lore_read') or public.ai_may(id, 'notes_read'));
create policy campaigns_ai_insert on public.campaigns as restrictive for insert to authenticated
  with check (not public.request_is_ai());
create policy campaigns_ai_update on public.campaigns as restrictive for update to authenticated
  using (not public.request_is_ai());
create policy campaigns_ai_delete on public.campaigns as restrictive for delete to authenticated
  using (not public.request_is_ai());

-- ------------------------------------------------------------------------------------------ writing: internals
create function public.lore_no(code text, why text) returns void
language plpgsql set search_path = pg_catalog as $$
begin
  raise exception '%', why using errcode = code;
end $$;
create function public.lore_out(a public.lore_articles) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select to_jsonb(a) - 'search';
$$;
create function public.lore_words(j jsonb) returns text[]
language plpgsql immutable set search_path = pg_catalog as $$
begin
  if jsonb_typeof(j) <> 'array' then
    raise exception 'a list of words is expected' using errcode = 'PT400';
  end if;
  return coalesce((select array_agg(distinct w) from (
    select left(btrim(v), 160) w from jsonb_array_elements_text(j) v) x where w <> ''), '{}');
end $$;
-- the text fields of p laid over an article; anything else (a state, an id…) is refused, not ignored
create function public.lore_apply(a public.lore_articles, p jsonb) returns public.lore_articles
language plpgsql stable set search_path = public, pg_temp as $$
declare k text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    perform public.lore_no('PT400', 'an object is expected');
  end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('folder', 'title', 'aliases', 'summary', 'body', 'kind', 'tags') then
      perform public.lore_no('PT400', 'unknown field: ' || left(k, 40));
    end if;
  end loop;
  a.folder := case when p ? 'folder' then btrim(regexp_replace(coalesce(p ->> 'folder', ''), '\s*/+\s*', '/', 'g'), ' /') else a.folder end;
  a.title := case when p ? 'title' then btrim(coalesce(p ->> 'title', '')) else a.title end;
  a.summary := case when p ? 'summary' then coalesce(p ->> 'summary', '') else a.summary end;
  a.body := case when p ? 'body' then replace(coalesce(p ->> 'body', ''), E'\r\n', E'\n') else a.body end;
  a.kind := case when p ? 'kind' then coalesce(p ->> 'kind', 'autre') else a.kind end;
  if p ? 'aliases' then a.aliases := public.lore_words(p -> 'aliases'); end if;
  if p ? 'tags' then a.tags := public.lore_words(p -> 'tags'); end if;
  return a;
end $$;
-- the article, locked, if the caller may see it and read this very revision
create function public.lore_take(p_id uuid, p_rev integer) returns public.lore_articles
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles;
begin
  select * into a from public.lore_articles where id = p_id for update;
  if a.id is null or not public.lore_visible(a.id, a.campaign_id, a.review, a.audience, a.deleted_at) then
    perform public.lore_no('PT404', 'unknown article');
  end if;
  if p_rev is distinct from a.rev then
    perform public.lore_no('PT409', 'this article changed meanwhile (revision ' || a.rev || ')');
  end if;
  return a;
end $$;
create function public.lore_write(a public.lore_articles) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare b public.lore_articles;
begin
  update public.lore_articles set folder = a.folder, title = a.title, aliases = a.aliases, summary = a.summary,
    body = a.body, kind = a.kind, tags = a.tags, review = a.review, nature = a.nature, audience = a.audience,
    deleted_at = a.deleted_at where id = a.id returning * into b;
  return public.lore_out(b);
end $$;

-- ------------------------------------------------------------------------------------------ writing: articles
create function public.lore_create(p_campaign uuid, p jsonb, p_nature text default null, p_audience text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles; ai boolean := public.request_is_ai();
begin
  if not public.lore_writer(p_campaign) or not public.ai_may(p_campaign, 'lore_write') then
    perform public.lore_no('PT403', 'you cannot write there');
  end if;
  a.folder := ''; a.title := ''; a.aliases := '{}'; a.summary := ''; a.body := ''; a.kind := 'autre'; a.tags := '{}';
  a := public.lore_apply(a, p);
  a.nature := coalesce(p_nature, 'hypothese');
  a.audience := coalesce(p_audience, case when p_campaign is null then 'proprietaire' else 'mj' end);
  if ai and (a.nature = 'canon' or p_audience is not null) then
    perform public.lore_no('PT403', 'an AI writes drafts: it does not declare canon nor choose who sees them');
  end if;
  if (a.audience = 'public' and not public.can_edit_global())
     or (a.audience = 'proprietaire' and not public.lore_admin(p_campaign)) then
    perform public.lore_no('PT403', 'you cannot choose that audience');
  end if;
  -- always a draft: validating is a separate, human step (lore_set_status)
  insert into public.lore_articles (campaign_id, folder, title, aliases, summary, body, kind, tags, review, nature, audience)
  values (p_campaign, a.folder, a.title, a.aliases, a.summary, a.body, a.kind, a.tags, 'brouillon', a.nature, a.audience)
  returning * into a;
  return public.lore_out(a);
end $$;

create function public.lore_update(p_id uuid, p_rev integer, p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles;
begin
  a := public.lore_take(p_id, p_rev);
  if a.deleted_at is not null or not public.lore_writer(a.campaign_id) or not public.ai_may(a.campaign_id, 'lore_write') then
    perform public.lore_no('PT403', 'you cannot change this article');
  end if;
  if public.request_is_ai() and not (a.review = 'brouillon' and a.actor = 'ia' and a.created_actor = 'ia'
     and a.created_client = public.request_client() and a.created_by = auth.uid()) then
    perform public.lore_no('PT403', 'an AI changes only its own drafts: propose the change instead');
  end if;
  return public.lore_write(public.lore_apply(a, p));
end $$;

-- validate, declare canon, choose the audience: people only, three independent choices
create function public.lore_set_status(p_id uuid, p_rev integer, p_review text default null, p_nature text default null,
  p_audience text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles;
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not validate, declare canon nor publish');
  end if;
  a := public.lore_take(p_id, p_rev);
  if a.deleted_at is not null or not public.lore_writer(a.campaign_id) then
    perform public.lore_no('PT403', 'you cannot change this article');
  end if;
  if p_audience is distinct from a.audience and p_audience is not null and (
       ('public' in (p_audience, a.audience) and not public.can_edit_global())
       or (p_audience = 'proprietaire' and not public.lore_admin(a.campaign_id))) then
    perform public.lore_no('PT403', 'you cannot choose that audience');
  end if;
  a.review := coalesce(p_review, a.review);
  a.nature := coalesce(p_nature, a.nature);
  a.audience := coalesce(p_audience, a.audience);
  return public.lore_write(a);
end $$;

create function public.lore_trash(p_id uuid, p_rev integer, p_restore boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles;
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not delete');
  end if;
  a := public.lore_take(p_id, p_rev);
  if not public.lore_writer(a.campaign_id) then
    perform public.lore_no('PT403', 'you cannot change this article');
  end if;
  a.deleted_at := case when p_restore then null else coalesce(a.deleted_at, now()) end;
  return public.lore_write(a);
end $$;

-- the text of an earlier version, as a new version; the three states stay as they are today
create function public.lore_revert(p_id uuid, p_rev integer, p_to integer) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles; r public.lore_revisions;
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not restore versions');
  end if;
  a := public.lore_take(p_id, p_rev);
  if a.deleted_at is not null or not public.lore_writer(a.campaign_id) then
    perform public.lore_no('PT403', 'you cannot change this article');
  end if;
  select * into r from public.lore_revisions where article_id = p_id and rev = p_to;
  if r.article_id is null or (r.audience = 'proprietaire' and not public.lore_admin(a.campaign_id)) then
    perform public.lore_no('PT404', 'unknown version');
  end if;
  a.folder := r.folder; a.title := r.title; a.aliases := r.aliases; a.summary := r.summary; a.body := r.body;
  a.kind := r.kind; a.tags := r.tags;
  return public.lore_write(a);
end $$;

-- ------------------------------------------------------------------------------------------ writing: proposals
-- a GM may propose a change of the global canon they read; an AI proposes for its user
create function public.lore_propose(p_id uuid, p_rev integer, p jsonb, p_reason text default '') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.lore_articles; b public.lore_articles; o public.lore_proposals;
begin
  a := public.lore_take(p_id, p_rev);
  if a.deleted_at is not null or not (public.lore_writer(a.campaign_id) or (a.campaign_id is null and public.is_any_gm()))
     or not public.ai_may(a.campaign_id, 'lore_write') then
    perform public.lore_no('PT403', 'you cannot propose a change here');
  end if;
  b := public.lore_apply(a, p);
  if char_length(b.title) not between 1 and 160 or char_length(b.body) > 200000 or char_length(b.summary) > 1000 then
    perform public.lore_no('PT400', 'a title is needed, and the text must fit');
  end if;
  insert into public.lore_proposals (article_id, campaign_id, base_rev, patch, reason, created_by, actor, client_id)
  values (a.id, a.campaign_id, a.rev, p, coalesce(p_reason, ''), auth.uid(),
    case when public.request_is_ai() then 'ia' else 'humain' end, public.request_client())
  returning * into o;
  return to_jsonb(o);
end $$;
create function public.lore_decide(p_proposal uuid, p_accept boolean, p_note text default '') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.lore_proposals; a public.lore_articles;
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not decide');
  end if;
  select * into o from public.lore_proposals where id = p_proposal for update;
  select * into a from public.lore_articles where id = o.article_id;
  if o.id is null or not public.lore_writer(o.campaign_id)
     or not public.lore_visible(a.id, a.campaign_id, a.review, a.audience, a.deleted_at) then
    perform public.lore_no('PT404', 'unknown proposal');
  end if;
  if o.status <> 'ouverte' then
    perform public.lore_no('PT409', 'this proposal was already decided');
  end if;
  if p_accept then
    perform public.lore_update(o.article_id, o.base_rev, o.patch); -- PT409 when the article changed since
  end if;
  update public.lore_proposals set status = case when p_accept then 'acceptee' else 'refusee' end,
    decided_by = auth.uid(), decided_at = now(), note = coalesce(p_note, '') where id = o.id returning * into o;
  return to_jsonb(o);
end $$;

-- ------------------------------------------------------------------------------------------ reveals
create function public.lore_reveal(p_id uuid, p_campaign uuid, p_group uuid default null, p_on boolean default true)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  if p_on then
    insert into public.reveals (entity, entity_id, campaign_id, group_id)
    values ('lore_articles', p_id, p_campaign, coalesce(p_group::text, ''))
    on conflict do nothing;
  else
    delete from public.reveals where entity = 'lore_articles' and entity_id = p_id and campaign_id = p_campaign
      and group_id = coalesce(p_group::text, '');
  end if;
end $$;

-- ------------------------------------------------------------------------------------------ importing Markdown
-- begin → one call per file → finish (which checks every text again) ; undo at any time.
-- The site downloads a backup first and gives its fingerprint; without it a person cannot start an import.
create function public.lore_import_begin(p_campaign uuid, p_label text, p_backup_sha256 text default '') returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare i uuid;
begin
  if not public.lore_writer(p_campaign) or not public.ai_may(p_campaign, 'lore_write') then
    perform public.lore_no('PT403', 'you cannot write there');
  end if;
  if coalesce(p_backup_sha256, '') = '' and not public.request_is_ai() then
    perform public.lore_no('PT400', 'a backup comes before an import');
  end if;
  insert into public.lore_imports (campaign_id, label, backup_sha256, created_by, actor, client_id)
  values (p_campaign, coalesce(p_label, ''), coalesce(p_backup_sha256, ''), auth.uid(),
    case when public.request_is_ai() then 'ia' else 'humain' end, public.request_client()) returning id into i;
  return i;
end $$;
create function public.lore_import_mine(p_import uuid) returns public.lore_imports
language plpgsql security definer set search_path = public, pg_temp as $$
declare i public.lore_imports;
begin
  select * into i from public.lore_imports where id = p_import for update;
  if i.id is null or i.created_by is distinct from auth.uid() or i.client_id <> public.request_client()
     or not public.lore_writer(i.campaign_id) or not public.ai_may(i.campaign_id, 'lore_write') then
    perform public.lore_no('PT404', 'unknown import');
  end if;
  return i;
end $$;
-- p: path, raw, article {title, body…}, nature, meta, mode create | update, article_id + rev (update), force
create function public.lore_import_file(p_import uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  i public.lore_imports; a public.lore_articles; j jsonb; ai boolean := public.request_is_ai();
  v_raw text := coalesce(p ->> 'raw', ''); v_path text := coalesce(p ->> 'path', '');
  sha text := encode(sha256(convert_to(coalesce(p ->> 'raw', ''), 'UTF8')), 'hex');
  storm boolean := public.lore_is_brainstorm(v_path); nat text := coalesce(p ->> 'nature', 'hypothese');
  m text := coalesce(p ->> 'mode', 'create'); force boolean := coalesce((p ->> 'force')::boolean, false);
begin
  i := public.lore_import_mine(p_import);
  if i.status <> 'en_cours' then
    perform public.lore_no('PT409', 'this import is over');
  end if;
  if m not in ('create', 'update') or (ai and (m = 'update' or force)) then
    perform public.lore_no('PT403', 'an AI import only creates drafts');
  end if;
  -- the very same file is never imported twice
  select x.* into a from public.lore_sources s join public.lore_articles x on x.id = s.article_id
  where s.sha256 = sha and s.campaign_id is not distinct from i.campaign_id and x.deleted_at is null limit 1;
  if a.id is not null then
    return jsonb_build_object('status', 'identique', 'id', case when public.lore_visible(a.id, a.campaign_id, a.review, a.audience, a.deleted_at) then a.id end);
  end if;
  if m = 'create' and not force then
    -- same file, new content; or a page of that name written here: the caller decides, nothing is written
    select x.* into a from public.lore_sources s join public.lore_articles x on x.id = s.article_id
    where s.path = v_path and s.campaign_id is not distinct from i.campaign_id and x.deleted_at is null
      and public.lore_visible(x.id, x.campaign_id, x.review, x.audience, x.deleted_at)
    order by s.created_at desc limit 1;
    if a.id is not null then
      return jsonb_build_object('status', 'conflit', 'id', a.id, 'rev', a.rev);
    end if;
    select x.* into a from public.lore_articles x
    where public.lore_key(x.title) = public.lore_key(p -> 'article' ->> 'title')
      and x.campaign_id is not distinct from i.campaign_id and x.deleted_at is null
      and public.lore_visible(x.id, x.campaign_id, x.review, x.audience, x.deleted_at) limit 1;
    if a.id is not null then
      return jsonb_build_object('status', 'doublon', 'id', a.id, 'rev', a.rev);
    end if;
  end if;
  if m = 'update' then
    j := public.lore_update((p ->> 'article_id')::uuid, (p ->> 'rev')::integer, p -> 'article');
    if (j ->> 'campaign_id')::uuid is distinct from i.campaign_id then
      perform public.lore_no('PT403', 'that article is in another place');
    end if;
  else
    -- a draft, always; « canon » is kept as a claim to check, never for a brainstorm nor from an AI
    if storm or (ai and nat = 'canon') then nat := 'hypothese'; end if;
    j := public.lore_create(i.campaign_id, p -> 'article', nat, null);
  end if;
  insert into public.lore_sources (article_id, import_id, campaign_id, mode, article_rev, path, sha256, body_sha256, raw, meta)
  values ((j ->> 'id')::uuid, i.id, i.campaign_id, m, (j ->> 'rev')::integer, v_path, sha,
    encode(sha256(convert_to(j ->> 'body', 'UTF8')), 'hex'), v_raw, coalesce(p -> 'meta', '{}'));
  return jsonb_build_object('status', case m when 'create' then 'cree' else 'modifie' end, 'id', j ->> 'id',
    'rev', (j ->> 'rev')::integer, 'body_sha256', encode(sha256(convert_to(j ->> 'body', 'UTF8')), 'hex'));
end $$;
-- the import is « verifie » only when every expected file is there and reads back exactly as it was written
create function public.lore_import_finish(p_import uuid, p_expected integer) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare i public.lore_imports; n integer; bad integer;
begin
  i := public.lore_import_mine(p_import);
  if i.status <> 'en_cours' then
    perform public.lore_no('PT409', 'this import is over');
  end if;
  select count(*), count(*) filter (where r.article_id is null
      or encode(sha256(convert_to(r.body, 'UTF8')), 'hex') <> s.body_sha256) into n, bad
  from public.lore_sources s left join public.lore_revisions r on r.article_id = s.article_id and r.rev = s.article_rev
  where s.import_id = i.id;
  if n is distinct from p_expected or bad > 0 then
    return jsonb_build_object('status', 'en_cours', 'ecrits', n, 'attendus', p_expected, 'illisibles', bad);
  end if;
  update public.lore_imports set status = 'verifie', finished_at = now() where id = i.id;
  return jsonb_build_object('status', 'verifie', 'ecrits', n, 'attendus', p_expected, 'illisibles', 0);
end $$;
-- created articles go to the bin, updated ones get their previous text back; what someone changed since is kept
create function public.lore_import_undo(p_import uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare i public.lore_imports; s record; done integer := 0; kept jsonb := '[]';
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not undo an import');
  end if;
  select * into i from public.lore_imports where id = p_import for update;
  if i.id is null or not public.lore_writer(i.campaign_id)
     or not (i.created_by is not distinct from auth.uid() or public.lore_admin(i.campaign_id)) then
    perform public.lore_no('PT404', 'unknown import');
  end if;
  if i.status = 'annule' then
    perform public.lore_no('PT409', 'this import is already undone');
  end if;
  for s in select x.*, a.rev as now_rev, a.deleted_at as gone, a.title as t from public.lore_sources x
           join public.lore_articles a on a.id = x.article_id where x.import_id = i.id order by x.created_at desc loop
    if s.now_rev <> s.article_rev or s.gone is not null then
      kept := kept || jsonb_build_object('id', s.article_id, 'title', s.t);
    elsif s.mode = 'create' then
      perform public.lore_trash(s.article_id, s.now_rev);
      done := done + 1;
    else
      perform public.lore_revert(s.article_id, s.now_rev, s.article_rev - 1);
      done := done + 1;
    end if;
  end loop;
  update public.lore_imports set status = 'annule', finished_at = now() where id = i.id;
  return jsonb_build_object('status', 'annule', 'annules', done, 'gardes', kept);
end $$;

-- ------------------------------------------------------------------------------------------ prep notes
create function public.prep_save(p_campaign uuid, p_id uuid, p_rev integer, p_title text, p_body text,
  p_review text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.prep_notes; ai boolean := public.request_is_ai();
begin
  if not public.is_gm(p_campaign) or not public.ai_may(p_campaign, 'notes_write') then
    perform public.lore_no('PT403', 'prep notes are for the GMs of the campaign');
  end if;
  if ai and coalesce(p_review, 'brouillon') <> 'brouillon' then
    perform public.lore_no('PT403', 'an AI writes drafts');
  end if;
  if p_id is null then
    insert into public.prep_notes (campaign_id, title, body, review, created_actor, created_client, actor, client_id)
    values (p_campaign, btrim(coalesce(p_title, '')), coalesce(p_body, ''), coalesce(p_review, 'brouillon'), '', '', '', '')
    returning * into n;
    return to_jsonb(n);
  end if;
  select * into n from public.prep_notes where id = p_id and campaign_id = p_campaign for update;
  if n.id is null or (ai and not public.ai_may(p_campaign, 'notes_read')) then
    perform public.lore_no('PT404', 'unknown note');
  end if;
  if n.rev is distinct from p_rev then
    perform public.lore_no('PT409', 'this note changed meanwhile (revision ' || n.rev || ')');
  end if;
  if n.deleted_at is not null or (ai and not (n.review = 'brouillon' and n.created_actor = 'ia' and n.actor = 'ia'
     and n.created_client = public.request_client() and n.created_by = auth.uid())) then
    perform public.lore_no('PT403', 'an AI changes only its own drafts');
  end if;
  update public.prep_notes set title = btrim(coalesce(p_title, n.title)), body = coalesce(p_body, n.body),
    review = coalesce(p_review, n.review) where id = n.id returning * into n;
  return to_jsonb(n);
end $$;
create function public.prep_trash(p_id uuid, p_rev integer, p_restore boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.prep_notes;
begin
  if public.request_is_ai() then
    perform public.lore_no('PT403', 'an AI does not delete');
  end if;
  select * into n from public.prep_notes where id = p_id for update;
  if n.id is null or not public.is_gm(n.campaign_id) then
    perform public.lore_no('PT404', 'unknown note');
  end if;
  if n.rev is distinct from p_rev then
    perform public.lore_no('PT409', 'this note changed meanwhile (revision ' || n.rev || ')');
  end if;
  update public.prep_notes set deleted_at = case when p_restore then null else now() end where id = n.id returning * into n;
  return to_jsonb(n);
end $$;

-- ------------------------------------------------------------------------------------------ reading
-- security invoker: the policies above decide what each of these returns
create function public.lore_me() returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select jsonb_build_object('global_write', public.lore_writer(null) and public.ai_may(null, 'lore_write'),
    'global_read', public.ai_may(null, 'lore_read'),
    'gm', public.is_any_gm(), 'ai', public.request_is_ai(),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'archived', c.archived,
      'gm', public.is_gm(c.id), 'owner', public.is_campaign_owner(c.id),
      'lore_write', public.lore_writer(c.id) and public.ai_may(c.id, 'lore_write'),
      'notes', public.is_gm(c.id) and public.ai_may(c.id, 'notes_read')) order by c.name) from public.campaigns c), '[]'));
$$;
create function public.lore_list(p_campaign uuid default null) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'campaign_id', a.campaign_id, 'folder', a.folder,
    'title', a.title, 'summary', a.summary, 'kind', a.kind, 'review', a.review,
    'rev', a.rev, 'updated_at', a.updated_at, 'deleted_at', a.deleted_at) || public.lore_inside(a.id) order by public.lore_key(a.folder), public.lore_key(a.title)), '[]')
  from public.lore_articles a where a.campaign_id is null or a.campaign_id = p_campaign;
$$;
-- the links of an article, both ways. A [[name]] means, seen from a campaign, its own version of the world first.
-- Security definer, because a former name still leads somewhere for a reader who is not told it; so it filters itself:
-- the article and every page named must be visible to the caller (vis: one pass of the rule, whatever the links)
create function public.lore_around(p_id uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with vis as materialized (
    select v.id, v.campaign_id, v.folder, v.title, v.aliases, v.created_at, v.deleted_at from public.lore_articles v
    where public.lore_visible(v.id, v.campaign_id, v.review, v.audience, v.deleted_at)),
  a as (select id, campaign_id from vis where id = p_id),
  keys as (
    select v.id, v.campaign_id, v.created_at, 0 as pri, public.lore_key(v.title) as k from vis v where v.deleted_at is null
    union all select v.id, v.campaign_id, v.created_at, 1, public.lore_key(v.folder || '/' || v.title) from vis v
      where v.folder <> '' and v.deleted_at is null
    union all select v.id, v.campaign_id, v.created_at, 2, public.lore_key(x) from vis v, unnest(v.aliases) x where v.deleted_at is null),
  outs as (
    select l.name, (select k.id from keys k where k.k = l.to_key and (k.campaign_id is null or k.campaign_id = a.campaign_id)
      order by (k.campaign_id is null), k.pri, k.created_at limit 1) as id
    from public.lore_links l, a where l.from_id = a.id),
  ins as (
    select distinct b.id, b.title, b.folder from a, keys me, public.lore_links l, vis b
    where me.id = a.id and l.to_key = me.k and b.id = l.from_id and b.id <> a.id and b.deleted_at is null
      and (select k.id from keys k where k.k = l.to_key and (k.campaign_id is null or k.campaign_id = b.campaign_id)
        order by (k.campaign_id is null), k.pri, k.created_at limit 1) = a.id)
  select jsonb_build_object(
    'links', coalesce((select jsonb_agg(jsonb_build_object('name', o.name, 'id', o.id) order by o.name) from outs o), '[]'),
    'backlinks', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'folder', i.folder) order by i.title) from ins i), '[]'));
$$;
create function public.lore_get(p_id uuid) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select jsonb_build_object('id', x.id, 'campaign_id', x.campaign_id, 'folder', x.folder, 'title', x.title,
    'summary', x.summary, 'body', x.body, 'kind', x.kind, 'review', x.review,
    'rev', x.rev, 'created_at', x.created_at, 'updated_at', x.updated_at, 'deleted_at', x.deleted_at)
    || public.lore_inside(x.id) || public.lore_around(x.id) || jsonb_build_object(
    'writable', x.deleted_at is null and public.lore_writer(x.campaign_id) and public.ai_may(x.campaign_id, 'lore_write'),
    'admin', public.lore_admin(x.campaign_id),
    'reveals', coalesce((select jsonb_agg(jsonb_build_object('campaign_id', r.campaign_id, 'group_id', nullif(r.group_id, ''),
      'at', r.revealed_at)) from public.reveals r where r.entity = 'lore_articles' and r.entity_id = x.id), '[]'),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('path', s.path, 'sha256', s.sha256, 'at', s.created_at,
      'import_id', s.import_id, 'meta', s.meta) order by s.created_at desc) from public.lore_sources s where s.article_id = x.id), '[]'),
    'proposals', coalesce((select jsonb_agg(to_jsonb(o) order by o.created_at) from public.lore_proposals o
      where o.article_id = x.id and o.status = 'ouverte'), '[]'))
  from public.lore_articles x where x.id = p_id;
$$;
create function public.lore_history(p_id uuid) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(to_jsonb(r) order by r.rev desc), '[]') from (
    select * from public.lore_revisions where article_id = p_id order by rev desc limit 100) r;
$$;
create function public.lore_search(p_q text, p_campaign uuid default null, p_limit integer default 20) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  with q as (select websearch_to_tsquery('simple'::regconfig, public.lore_key(left(p_q, 200))) t, public.lore_key(left(p_q, 200)) k),
  hit as (
    select a.id, a.campaign_id, a.folder, a.title, a.summary, a.body, a.kind, a.review, a.rev, a.updated_at, ts_rank(a.search, q.t) + case when q.k <> '' and strpos(public.lore_key(a.title), q.k) > 0 then 1 else 0 end as score, q.t
    from public.lore_articles a, q
    where a.deleted_at is null and (a.campaign_id is null or a.campaign_id = p_campaign)
      and (a.search @@ q.t or (q.k <> '' and strpos(public.lore_key(a.title), q.k) > 0))
    order by score desc, a.updated_at desc limit least(greatest(coalesce(p_limit, 20), 1), 50))
  select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'campaign_id', h.campaign_id, 'folder', h.folder, 'title', h.title,
    'summary', h.summary, 'kind', h.kind, 'review', h.review, 'rev', h.rev,
    'extract', ts_headline('simple'::regconfig, left(h.body, 20000), h.t, 'StartSel="", StopSel="", MaxWords=40, MinWords=15'))
    || (public.lore_inside(h.id) - '{tags,aliases,actor,client_id,created_actor,created_client,created_by,updated_by}'::text[])
    order by h.score desc), '[]') from hit h;
$$;
-- everything the caller may read, whole: the export and the backup before an import
create function public.lore_export(p_campaign uuid default null) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'campaign_id', a.campaign_id, 'folder', a.folder, 'title', a.title,
    'summary', a.summary, 'body', a.body, 'kind', a.kind, 'review', a.review,
    'rev', a.rev, 'created_at', a.created_at, 'updated_at', a.updated_at, 'deleted_at', a.deleted_at)
    || public.lore_inside(a.id) || jsonb_build_object(
    'reveals', coalesce((select jsonb_agg(jsonb_build_object('campaign_id', r.campaign_id, 'group_id', nullif(r.group_id, '')))
      from public.reveals r where r.entity = 'lore_articles' and r.entity_id = a.id), '[]'),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('path', s.path, 'sha256', s.sha256, 'at', s.created_at) order by s.created_at)
      from public.lore_sources s where s.article_id = a.id), '[]'))
    order by a.folder, a.title), '[]')
  from public.lore_articles a where a.campaign_id is not distinct from p_campaign;
$$;
create function public.prep_list(p_campaign uuid) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(to_jsonb(n) - 'body' order by n.updated_at desc), '[]')
  from public.prep_notes n where n.campaign_id = p_campaign and n.deleted_at is null;
$$;
create function public.prep_get(p_id uuid) returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select to_jsonb(n) from public.prep_notes n where n.id = p_id;
$$;

-- ------------------------------------------------------------------------------------------ who may call what
-- Supabase gives every new function to anon and authenticated: take it all back, then open the API only
do $$
declare
  f record;
  api text[] := array['lore_create', 'lore_update', 'lore_set_status', 'lore_trash', 'lore_revert', 'lore_propose',
    'lore_decide', 'lore_reveal', 'lore_import_begin', 'lore_import_file', 'lore_import_finish', 'lore_import_undo',
    'prep_save', 'prep_trash', 'lore_me', 'lore_list', 'lore_get', 'lore_history', 'lore_search', 'lore_export',
    'prep_list', 'prep_get',
    -- used by the policies and by the reading functions, which run as the caller; each speaks of the caller only
    'ai_may', 'is_any_gm', 'lore_admin', 'lore_writer', 'lore_visible', 'in_group', 'lore_key', 'lore_inside', 'lore_around'];
  closed text[] := array['lore_is_brainstorm', 'lore_revealed', 'lore_stamp', 'lore_keep', 'prep_stamp', 'prep_keep',
    'reveals_guard', 'group_gone', 'members_no_ai', 'lore_no', 'lore_out', 'lore_words', 'lore_apply', 'lore_take', 'lore_write',
    'lore_import_mine'];
begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.proname = any (api || closed) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n = any (api) then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
