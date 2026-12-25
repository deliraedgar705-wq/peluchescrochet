-- Execute in Supabase SQL Editor for the Peluchitos project.

create table if not exists public.peluchitos_products (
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

create table if not exists public.peluchitos_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.peluchitos_products enable row level security;
alter table public.peluchitos_admins enable row level security;

create or replace function public.is_peluchitos_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.peluchitos_admins
    where user_id = auth.uid()
  );
$$;

grant execute on function public.is_peluchitos_admin() to authenticated;

grant select on table public.peluchitos_products to anon, authenticated;
grant insert, update, delete on table public.peluchitos_products to authenticated;
grant select on table public.peluchitos_admins to authenticated;

drop policy if exists "Public read active Peluchitos products" on public.peluchitos_products;
create policy "Public read active Peluchitos products"
on public.peluchitos_products for select
to anon, authenticated
using (active = true);

drop policy if exists "Peluchitos admins read all products" on public.peluchitos_products;
create policy "Peluchitos admins read all products"
on public.peluchitos_products for select
to authenticated
using (public.is_peluchitos_admin());

drop policy if exists "Peluchitos admins insert products" on public.peluchitos_products;
create policy "Peluchitos admins insert products"
on public.peluchitos_products for insert
to authenticated
with check (public.is_peluchitos_admin());

drop policy if exists "Peluchitos admins update products" on public.peluchitos_products;
create policy "Peluchitos admins update products"
on public.peluchitos_products for update
to authenticated
using (public.is_peluchitos_admin())
with check (public.is_peluchitos_admin());

drop policy if exists "Peluchitos admins delete products" on public.peluchitos_products;
create policy "Peluchitos admins delete products"
on public.peluchitos_products for delete
to authenticated
using (public.is_peluchitos_admin());

drop policy if exists "Admins can see own admin record" on public.peluchitos_admins;
create policy "Admins can see own admin record"
on public.peluchitos_admins for select
to authenticated
using (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('peluchitos-images', 'peluchitos-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public read Peluchitos images" on storage.objects;
create policy "Public read Peluchitos images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'peluchitos-images');

drop policy if exists "Peluchitos admins upload images" on storage.objects;
create policy "Peluchitos admins upload images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'peluchitos-images'
  and public.is_peluchitos_admin()
);

drop policy if exists "Peluchitos admins update images" on storage.objects;
create policy "Peluchitos admins update images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'peluchitos-images'
  and public.is_peluchitos_admin()
)
with check (
  bucket_id = 'peluchitos-images'
  and public.is_peluchitos_admin()
);

drop policy if exists "Peluchitos admins delete images" on storage.objects;
create policy "Peluchitos admins delete images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'peluchitos-images'
  and public.is_peluchitos_admin()
);
