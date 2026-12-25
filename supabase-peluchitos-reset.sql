-- Execute this as an administrator in Supabase SQL Editor.
-- It recreates Peluchitos database objects and deletes existing Peluchitos product data.
-- Storage files are not deleted by this script.

begin;

-- Storage objects and buckets cannot be deleted directly from SQL in Supabase.
-- Remove old files from Storage > peluchitos-images in the dashboard, or use
-- the Storage API, before or after recreating the database objects.

drop table if exists public.peluchitos_admins cascade;
drop table if exists public.peluchitos_products cascade;

create table public.peluchitos_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  category text not null check (category in ('animalitos', 'fantasia', 'mini')),
  label text not null default '',
  emoji text not null default '',
  tone text not null default 'pink',
  image_path text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.peluchitos_products enable row level security;

grant select on table public.peluchitos_products to anon, authenticated;
grant insert, update, delete on table public.peluchitos_products to authenticated;

create policy "Public read active Peluchitos products"
on public.peluchitos_products for select
to anon
using (active = true);

create policy "Authenticated read all Peluchitos products"
on public.peluchitos_products for select
to authenticated
using (auth.uid() is not null);

create policy "Authenticated users insert Peluchitos products"
on public.peluchitos_products for insert
to authenticated
with check (auth.uid() is not null);

create policy "Authenticated users update Peluchitos products"
on public.peluchitos_products for update
to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

create policy "Authenticated users delete Peluchitos products"
on public.peluchitos_products for delete
to authenticated
using (auth.uid() is not null);

-- The peluchitos-images bucket should be created manually in Storage.
-- Keep it public or ensure the public read policy below matches your setup.

-- Remove old Peluchitos policies if they still exist.
drop policy if exists "Public read Peluchitos images" on storage.objects;
drop policy if exists "Peluchitos admins upload images" on storage.objects;
drop policy if exists "Peluchitos admins update images" on storage.objects;
drop policy if exists "Peluchitos admins delete images" on storage.objects;
drop policy if exists "Authenticated users upload Peluchitos images" on storage.objects;
drop policy if exists "Authenticated users update Peluchitos images" on storage.objects;
drop policy if exists "Authenticated users delete Peluchitos images" on storage.objects;

create policy "Public read Peluchitos images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'peluchitos-images');

create policy "Authenticated users upload Peluchitos images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'peluchitos-images'
  and auth.uid() is not null
);

create policy "Authenticated users update Peluchitos images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'peluchitos-images'
  and auth.uid() is not null
)
with check (
  bucket_id = 'peluchitos-images'
  and auth.uid() is not null
);

create policy "Authenticated users delete Peluchitos images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'peluchitos-images'
  and auth.uid() is not null
);

commit;
