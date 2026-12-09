-- =====================================================================
-- ESQUEMA SQL PARA SUPABASE — PROYECTO DETALLES QR
-- Instrucciones:
-- 1. En tu panel de Supabase ve a "SQL Editor" -> "New query"
-- 2. Pega todo este código y haz clic en "Run"
-- =====================================================================

-- 1. Crear la tabla principal de detalles personalizados
create table if not exists public.gifts (
  slug text primary key,
  theme text not null default 'flores',
  sender_name text not null,
  recipient_name text not null,
  message text not null,
  image_url text,
  gallery_images jsonb not null default '[]'::jsonb,
  surprise_reasons jsonb not null default '[]'::jsonb,
  recipient_relation text not null default '',
  start_date text not null,
  song_title text,
  music_url text,
  music_start_seconds integer not null default 0,
  music_clip_duration integer not null default 30,
  location_name text not null default 'Lima, Perú',
  buyer_phone text not null default '',
  is_paid boolean not null default false,
  payment_status text not null default 'pending',
  payment_receipt_url text,
  payment_amount text not null default 'S/ 14.90',
  instagram_handle text not null default '',
  created_at timestamptz not null default now()
);

-- Si ya habías creado la tabla antes, estas líneas agregan las columnas nuevas sin borrar tus datos:
-- Nota: Los registros antiguos que ya existían quedan marcados como 'approved' para que sigan funcionando.
alter table public.gifts add column if not exists location_name text not null default 'Lima, Perú';
alter table public.gifts add column if not exists buyer_phone text not null default '';
alter table public.gifts add column if not exists payment_status text not null default 'approved';
alter table public.gifts add column if not exists payment_receipt_url text;
alter table public.gifts add column if not exists payment_amount text not null default 'S/ 14.90';
alter table public.gifts add column if not exists gallery_images jsonb not null default '[]'::jsonb;
alter table public.gifts add column if not exists surprise_reasons jsonb not null default '[]'::jsonb;
alter table public.gifts add column if not exists recipient_relation text not null default '';
alter table public.gifts add column if not exists instagram_handle text not null default '';

-- Tabla de configuración global (ej. activar o desactivar temáticas de temporada y promos desde /admin)
create table if not exists public.app_settings (
  key text primary key,
  value_bool boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

insert into public.app_settings (key, value_bool)
values
  ('navidad_enabled', true),
  ('instagram_promo_enabled', true)
on conflict (key) do nothing;

-- Tabla de analíticas propias de Grelly (visitas, origen, clics, vistas previas y embudo en /admin)
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  event_type text not null,
  session_id text not null default '',
  path text not null default '/',
  theme text not null default '',
  label text not null default '',
  source text not null default 'Directo',
  device text not null default 'mobile',
  country text not null default '',
  city text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created_at
  on public.analytics_events (created_at desc);

create index if not exists idx_analytics_events_type_created
  on public.analytics_events (event_type, created_at desc);

alter table public.analytics_events enable row level security;

-- 2. Activar Row Level Security (RLS) y CERRAR todo acceso público directo desde el navegador.
-- Todas las operaciones pasan exclusivamente por las API Routes del servidor Next.js con SUPABASE_SERVICE_ROLE_KEY.
alter table public.gifts enable row level security;

drop policy if exists "Lectura publica de detalles" on public.gifts;
drop policy if exists "Creacion publica de detalles" on public.gifts;
drop policy if exists "Actualizacion publica de detalles" on public.gifts;
drop policy if exists "Eliminacion publica de detalles" on public.gifts;

-- 3. Crear el bucket público para almacenar las fotografías ("gift-photos")
-- Nota: Como el bucket es public = true, las URLs directas de las fotos ya cargan
-- sin necesidad de una política SELECT abierta (así nadie puede listar toda la carpeta).
insert into storage.buckets (id, name, public)
values ('gift-photos', 'gift-photos', true)
on conflict (id) do nothing;

drop policy if exists "Lectura publica de fotos" on storage.objects;

drop policy if exists "Subida publica de fotos" on storage.objects;
create policy "Subida publica de fotos"
  on storage.objects
  for insert
  with check (bucket_id = 'gift-photos');
