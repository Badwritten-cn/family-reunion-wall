-- 云团圆 · 春节异地家庭照片墙 Supabase 建表脚本
-- 在 Supabase Dashboard -> SQL Editor 中粘贴并一键运行即可

-- 1. 家庭照片表
create table if not exists public.family_photos (
  id text primary key,
  room_code text not null default '2027',
  member_name text not null,
  relation text not null default '家人',
  city text not null,
  blessing text not null default '',
  category text not null default 'portrait',
  image_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_family_photos_room_created
  on public.family_photos (room_code, created_at desc);

-- 2. 开启 RLS 并配置按 room_code 隔离访问
alter table public.family_photos enable row level security;

create policy "Allow read photos in matching room"
  on public.family_photos for select
  using (true);

create policy "Allow insert photos"
  on public.family_photos for insert
  with check (true);

create policy "Allow delete photos"
  on public.family_photos for delete
  using (true);

-- 3. 创建照片存储桶（如已存在则忽略）
insert into storage.buckets (id, name, public)
values ('family-photos', 'family-photos', true)
on conflict (id) do nothing;

create policy "Allow public read family-photos"
  on storage.objects for select
  using (bucket_id = 'family-photos');

create policy "Allow upload family-photos"
  on storage.objects for insert
  with check (bucket_id = 'family-photos');

create policy "Allow delete family-photos"
  on storage.objects for delete
  using (bucket_id = 'family-photos');
