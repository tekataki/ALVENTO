-- ─────────────────────────────────────────────────────────────────────────────
-- ALVENTO · catálogo de la tienda (drops, prendas, colores, variantes y ajustes)
--
-- Lectura pública limitada a lo publicado mediante RLS; escrituras solo con la
-- llave de servicio (servidor / futuro Ibis CRM). Importes en centavos MXN.
-- `external_ref` guarda el id estable compartido con la tienda y el CRM.
-- ─────────────────────────────────────────────────────────────────────────────

-- gen_random_uuid() es nativo desde Postgres 13 (no requiere extensiones).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Drops ───────────────────────────────────────────────────────────────────
create table public.drops (
  id uuid primary key default gen_random_uuid(),
  external_ref text unique,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  code text not null,
  name text,
  sequence integer not null unique check (sequence between 1 and 9999),
  status text not null default 'draft'
    check (status in ('draft', 'announced', 'scheduled', 'live', 'closed')),
  -- Instante inequívoco; la zona de origen se guarda aparte para mostrar la hora local.
  launch_at timestamptz,
  launch_time_zone text not null default 'America/Mexico_City',
  summary text not null default '',
  hero_image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drops_scheduled_needs_date check (status <> 'scheduled' or launch_at is not null)
);

-- ── Prendas ─────────────────────────────────────────────────────────────────
create table public.products (
  id uuid primary key default gen_random_uuid(),
  external_ref text unique,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null check (category in ('hoodies', 'pants', 'playeras')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  drop_id uuid references public.drops (id) on delete set null,
  summary text not null default '',
  description text not null default '',
  details text[] not null default '{}',
  care text[] not null default '{}',
  price_cents integer check (price_cents is null or price_cents >= 0),
  price_status text not null default 'pending' check (price_status in ('confirmed', 'reference', 'pending')),
  currency text not null default 'MXN' check (currency = 'MXN'),
  size_guide jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_confirmed_price check (price_status <> 'confirmed' or price_cents is not null)
);

create index products_status_idx on public.products (status);
create index products_drop_idx on public.products (drop_id);

-- ── Colores (cada uno con sus fotos, en orden de galería) ───────────────────
create table public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  swatch text not null default '#111111',
  -- Ids del manifiesto de fotos de la tienda o URLs de Storage.
  images text[] not null default '{}',
  sort_order integer not null default 0,
  unique (product_id, slug)
);

create index product_colors_product_idx on public.product_colors (product_id);

-- ── Variantes (producto + color + talla) ────────────────────────────────────
create table public.variants (
  id uuid primary key default gen_random_uuid(),
  external_ref text unique,
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid not null references public.product_colors (id) on delete cascade,
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  sku text unique,
  -- Sobrescribe el precio del producto si existe.
  price_cents integer check (price_cents is null or price_cents >= 0),
  -- null = sin dato confirmado.
  stock integer check (stock is null or stock >= 0),
  status text not null default 'active' check (status in ('active', 'hidden')),
  updated_at timestamptz not null default now(),
  unique (product_id, color_id, size)
);

create index variants_product_idx on public.variants (product_id);

-- ── Ajustes del sitio (una sola fila) ───────────────────────────────────────
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  -- Un número solo se guarda cuando está confirmado: nunca se expone un destino dudoso.
  whatsapp_phone text check (whatsapp_phone is null or whatsapp_phone ~ '^[0-9]{10,15}$'),
  whatsapp_status text not null default 'unconfirmed' check (whatsapp_status in ('confirmed', 'unconfirmed')),
  instagram_handle text,
  tiktok_handle text,
  contact_email text,
  shipping_status text not null default 'unconfirmed' check (shipping_status in ('confirmed', 'unconfirmed')),
  shipping_summary text not null default 'El costo y los tiempos de envío se confirman contigo antes de pagar.',
  returns_status text not null default 'unconfirmed' check (returns_status in ('confirmed', 'unconfirmed')),
  returns_summary text not null default 'La política de cambios se publica antes del lanzamiento.',
  current_drop_id uuid references public.drops (id) on delete set null,
  next_drop_id uuid references public.drops (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint site_settings_phone_confirmed check (whatsapp_phone is null or whatsapp_status = 'confirmed')
);

create trigger drops_updated_at before update on public.drops for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger variants_updated_at before update on public.variants for each row execute function public.set_updated_at();
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

-- ── Seguridad: RLS + privilegios explícitos ─────────────────────────────────
alter table public.drops enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;
alter table public.variants enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.drops, public.products, public.product_colors, public.variants, public.site_settings from anon, authenticated;
grant select on public.drops, public.products, public.product_colors, public.variants, public.site_settings to anon, authenticated;

-- Solo lo que la tienda puede mostrar.
create policy "Drops visibles" on public.drops
  for select to anon, authenticated
  using (status <> 'draft');

create policy "Prendas publicadas" on public.products
  for select to anon, authenticated
  using (status = 'published');

create policy "Colores de prendas publicadas" on public.product_colors
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));

create policy "Variantes activas de prendas publicadas" on public.variants
  for select to anon, authenticated
  using (status = 'active' and exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));

create policy "Ajustes públicos" on public.site_settings
  for select to anon, authenticated
  using (true);

-- Sin políticas de insert/update/delete: anon y authenticated no escriben.
-- La llave de servicio (bypass RLS) queda solo en servidor.
