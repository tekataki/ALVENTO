-- ─────────────────────────────────────────────────────────────────────────────
-- ALVENTO · comunidad: canal de YouTube y registro de correos (descuento de bienvenida)
--
-- 1. `site_settings.youtube_handle`: tercera red oficial (Instagram, TikTok, YouTube).
-- 2. `newsletter_subscribers`: correos de quienes piden su código de bienvenida.
--    La llave pública (anon/authenticated) SOLO puede insertar, y solo con
--    consentimiento explícito. Nadie con la llave pública puede leer, cambiar ni
--    borrar registros: la lista se consulta desde el panel de Supabase o con la
--    llave de servicio (servidor / futuro Ibis CRM).
--    La tienda inserta sin pedir la fila de vuelta (sin RETURNING) y trata el
--    duplicado (23505) como éxito silencioso: quien se registra dos veces ve lo
--    mismo que la primera vez.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Redes: YouTube ──────────────────────────────────────────────────────────
alter table public.site_settings add column youtube_handle text;

-- ── Registro de correos ─────────────────────────────────────────────────────
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  -- Normalizado por la tienda (minúsculas, sin espacios). Mismo formato que
  -- isValidEmail() en src/lib/checkout/promo.ts.
  email text not null
    check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and length(email) <= 254),
  -- Sin consentimiento no hay registro.
  consent boolean not null check (consent),
  -- Dónde se registró ("home", "drop", …). Corto y libre.
  source text not null default 'web' check (length(source) <= 40),
  created_at timestamptz not null default now(),
  unique (email)
);

comment on table public.newsletter_subscribers is
  'Correos registrados para el código de bienvenida. Insert-only para la llave pública; lectura solo con service_role.';

-- ── Seguridad: RLS + privilegios explícitos ─────────────────────────────────
alter table public.newsletter_subscribers enable row level security;

-- Supabase concede todo por defecto en public: se retira y se concede solo lo justo.
revoke all on public.newsletter_subscribers from anon, authenticated;
-- Solo estas columnas: id y created_at los pone la base.
grant insert (email, consent, source) on public.newsletter_subscribers to anon, authenticated;

create policy "Registro con consentimiento" on public.newsletter_subscribers
  for insert to anon, authenticated
  with check (consent);

-- Sin políticas de select/update/delete: la llave pública no lee ni modifica la lista.
-- service_role (bypass RLS) conserva acceso completo para administrarla.
