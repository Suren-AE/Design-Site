-- SRJ VFX Supabase setup
-- Run this in Supabase SQL Editor after creating your project.
-- Then create a user in Authentication > Users and promote that user's UUID below.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user','admin'))
);

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  manufacturer text,
  model text,
  year text,
  category text,
  description text,
  front_image text,
  rear_image text,
  left_image text,
  right_image text,
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  music_path text,
  music_title text
);

alter table public.profiles enable row level security;
alter table public.cars enable row level security;
alter table public.site_settings enable row level security;

-- A signed-in user may read their own role record.
create policy "Users can read own profile"
on public.profiles for select to authenticated
using (auth.uid() = id);

-- Public visitors can read published designs only.
create policy "Public can read published cars"
on public.cars for select to anon, authenticated
using (published = true);

-- Only an admin can manage car records.
create policy "Admins manage cars"
on public.cars for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Public visitors can read the current soundtrack setting.
create policy "Public can read site settings"
on public.site_settings for select to anon, authenticated
using (id = 1);

create policy "Admins manage site settings"
on public.site_settings for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Create two PUBLIC buckets: car-images and site-audio.
insert into storage.buckets (id, name, public) values ('car-images','car-images',true)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('site-audio','site-audio',true)
on conflict (id) do nothing;

-- Anyone can view public portfolio assets.
create policy "Public can view car images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'car-images');

create policy "Public can view site audio"
on storage.objects for select to anon, authenticated
using (bucket_id = 'site-audio');

-- Admins can upload, update and delete objects in either bucket.
create policy "Admins manage portfolio storage"
on storage.objects for all to authenticated
using (
  bucket_id in ('car-images','site-audio')
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
)
with check (
  bucket_id in ('car-images','site-audio')
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- IMPORTANT: after creating your own account in Supabase Auth, replace
-- YOUR_AUTH_USER_UUID with that user's UUID and run:
-- insert into public.profiles (id, role) values ('YOUR_AUTH_USER_UUID', 'admin')
-- on conflict (id) do update set role = 'admin';
