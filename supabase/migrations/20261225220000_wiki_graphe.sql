-- Luparis — the encyclopedia as a graph (Fred, 25 December 2026): the pages someone may read and the links between them.
-- Needs 20261225180000_wiki_fondations.sql. Adds one reading function, no table, and changes nothing that exists.
--
-- Closed by default: a page is a node only if lore_visible() says the caller reads it, and a link is given only when
-- both its ends are such nodes. A [[name]] that leads to a hidden page, to a page nobody wrote or to the bin is simply
-- absent: no stub, no count, no name, so nothing tells that there is something there. The nature and the audience of a
-- page are not given (the site adds them for those who already know them). An AI is under lore_visible() like anywhere.
--
-- Security definer for the same reason as lore_around(): a former name still leads somewhere for a reader who is not
-- told it. It filters itself, in one pass of the access rule, and names the caller only.
-- Answer: { nodes: [{ id, title, kind, review, campaign_id }], links: [[a, b], …] } where a < b are places in nodes.
create function public.lore_graph(p_campaign uuid default null) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with vis as materialized (
    select v.id, v.campaign_id, v.folder, v.title, v.aliases, v.kind, v.review, v.created_at,
      row_number() over (order by public.lore_key(v.folder), public.lore_key(v.title), v.id) - 1 as n
    from public.lore_articles v
    where auth.uid() is not null and v.deleted_at is null and (v.campaign_id is null or v.campaign_id = p_campaign)
      and public.lore_visible(v.id, v.campaign_id, v.review, v.audience, v.deleted_at)),
  keys as materialized ( -- once: otherwise every name is worked out again for every link
    select v.n, v.campaign_id, v.created_at, 0 as pri, public.lore_key(v.title) as k from vis v
    union all select v.n, v.campaign_id, v.created_at, 1, public.lore_key(v.folder || '/' || v.title) from vis v where v.folder <> ''
    union all select v.n, v.campaign_id, v.created_at, 2, public.lore_key(x) from vis v, unnest(v.aliases) x),
  -- what each [[name]] means, seen from the page that says it (same order as lore_around)
  hits as (
    select distinct on (f.n, l.to_key) f.n as a, k.n as b
    from vis f join public.lore_links l on l.from_id = f.id
      join keys k on k.k = l.to_key and (k.campaign_id is null or k.campaign_id = f.campaign_id)
    order by f.n, l.to_key, (k.campaign_id is null), k.pri, k.created_at, k.n),
  pairs as (select distinct least(a, b) as a, greatest(a, b) as b from hits where a <> b)
  select jsonb_build_object(
    'nodes', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'title', v.title, 'kind', v.kind, 'review', v.review,
      'campaign_id', v.campaign_id) order by v.n) from vis v), '[]'),
    'links', coalesce((select jsonb_agg(jsonb_build_array(p.a, p.b) order by p.a, p.b) from pairs p), '[]'));
$$;
-- Supabase gives every new function to anon and authenticated
revoke all on function public.lore_graph(uuid) from public, anon, authenticated;
grant execute on function public.lore_graph(uuid) to authenticated;
