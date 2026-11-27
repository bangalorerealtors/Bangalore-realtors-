-- Run in Supabase Dashboard -> SQL Editor.
-- Each block is independent. Run only the block that matches the error you see.

-- ─────────────────────────────────────────────────────────────────────────────
-- A) Error: 'new row for relation "properties" violates check constraint ... category'
--    (the importer now saves plots with category = 'plot')
-- ─────────────────────────────────────────────────────────────────────────────
update public.properties set category = 'luxury-villa' where category = 'villa';  -- legacy value from the old admin form

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.properties'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.properties drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.properties
  add constraint properties_category_check
  check (category in ('apartment', 'luxury-villa', 'residential', 'office-space', 'plot'));

-- If instead the error mentions "invalid input value for enum", category is an ENUM type:
--   select t.typname from pg_type t join pg_attribute a on a.atttypid = t.oid
--   where a.attrelid = 'public.properties'::regclass and a.attname = 'category';
--   alter type <that_typname> add value if not exists 'plot';

-- ─────────────────────────────────────────────────────────────────────────────
-- B) Recommended: make slug unique (public pages look properties up by slug)
--    If this fails, find the duplicates first:
--      select slug, count(*) from public.properties group by slug having count(*) > 1;
-- ─────────────────────────────────────────────────────────────────────────────
create unique index if not exists properties_slug_key on public.properties (slug);

-- ─────────────────────────────────────────────────────────────────────────────
-- C) Error mentions "row-level security policy ... property_images"
--    (the importer now reports this error instead of hiding it)
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.property_images enable row level security;

drop policy if exists "public read property_images" on public.property_images;
create policy "public read property_images" on public.property_images
  for select using (true);

drop policy if exists "admins write property_images" on public.property_images;
create policy "admins write property_images" on public.property_images
  for all to authenticated using (true) with check (true);
