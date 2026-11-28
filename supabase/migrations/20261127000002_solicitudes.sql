-- ─────────────────────────────────────────────────────────────────────────────
-- ALVENTO · solicitudes de pedido (contrato alvento.order-request/v1)
--
-- Base para la futura integración con Ibis CRM. La tienda estática no escribe aquí
-- todavía: el pedido viaja por WhatsApp o como resumen copiado. Cuando exista un
-- servidor (Edge Function o Ibis), debe llamar a create_order_request con la llave
-- de servicio; la función vuelve a resolver precio, existencias y cantidades en la
-- base y nunca confía en importes enviados por el navegador.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.order_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^ALV-[2-9A-HJ-NP-Z]{6}$'),
  channel text not null check (channel in ('whatsapp', 'copy')),
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'paid', 'fulfilled', 'cancelled')),
  currency text not null default 'MXN' check (currency = 'MXN'),
  units integer not null check (units > 0),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_status text not null default 'pending' check (shipping_status in ('pending', 'quoted')),
  shipping_cents integer check (shipping_cents is null or shipping_cents >= 0),
  total_cents integer generated always as (
    case when shipping_cents is null then null else subtotal_cents + shipping_cents end
  ) stored,
  source jsonb not null default '{}',
  -- Referencia del pedido en Ibis CRM cuando se sincronice.
  crm_ref text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_request_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.order_requests (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.variants (id) on delete set null,
  -- Copias estables: el pedido conserva su historia aunque el catálogo cambie.
  product_ref text not null,
  variant_ref text not null,
  sku text,
  name text not null,
  color text not null,
  size text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  line_total_cents integer generated always as (quantity * unit_price_cents) stored
);

create index order_request_lines_order_idx on public.order_request_lines (order_id);

create trigger order_requests_updated_at before update on public.order_requests
  for each row execute function public.set_updated_at();

-- Datos de pedidos: solo servidor. Sin políticas para anon/authenticated.
alter table public.order_requests enable row level security;
alter table public.order_request_lines enable row level security;
revoke all on public.order_requests, public.order_request_lines from anon, authenticated;

-- ── Crear una solicitud re-resolviendo todo en la base ──────────────────────
create or replace function public.create_order_request(
  p_reference text,
  p_channel text,
  p_lines jsonb,
  p_source jsonb default '{}'
)
returns public.order_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.order_requests;
  v_line jsonb;
  v_qty integer;
  v_units integer := 0;
  v_subtotal integer := 0;
  r record;
begin
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'La solicitud no tiene prendas';
  end if;

  insert into public.order_requests (reference, channel, units, subtotal_cents, source)
  values (p_reference, p_channel, 1, 0, coalesce(p_source, '{}'))
  returning * into v_order;

  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_qty := nullif(v_line ->> 'quantity', '')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 10 then
      raise exception 'Cantidad inválida';
    end if;

    select v.id as variant_id, coalesce(v.external_ref, v.id::text) as variant_ref, v.sku, v.size, v.stock,
           v.status as variant_status, coalesce(v.price_cents, p.price_cents) as price, p.price_status,
           p.status as product_status, p.id as product_id, coalesce(p.external_ref, p.id::text) as product_ref,
           p.name, c.name as color, d.status as drop_status
      into r
      from public.variants v
      join public.products p on p.id = v.product_id
      join public.product_colors c on c.id = v.color_id
      left join public.drops d on d.id = p.drop_id
     where v.external_ref = v_line ->> 'variantId' or v.id::text = v_line ->> 'variantId';

    if not found then
      raise exception 'Variante inexistente: %', v_line ->> 'variantId';
    end if;
    if r.product_status <> 'published' or r.variant_status <> 'active' then
      raise exception 'Variante no disponible: %', r.variant_ref;
    end if;
    if r.drop_status is not null and r.drop_status <> 'live' then
      raise exception 'El drop aún no está abierto';
    end if;
    if r.price_status <> 'confirmed' or r.price is null then
      raise exception 'Precio sin confirmar: %', r.variant_ref;
    end if;
    if r.stock is not null and v_qty > r.stock then
      raise exception 'Sin existencias suficientes: %', coalesce(r.sku, r.variant_ref);
    end if;

    insert into public.order_request_lines
      (order_id, product_id, variant_id, product_ref, variant_ref, sku, name, color, size, quantity, unit_price_cents)
    values
      (v_order.id, r.product_id, r.variant_id, r.product_ref, r.variant_ref, r.sku, r.name, r.color, r.size, v_qty, r.price);

    v_units := v_units + v_qty;
    v_subtotal := v_subtotal + v_qty * r.price;
  end loop;

  update public.order_requests
     set units = v_units, subtotal_cents = v_subtotal
   where id = v_order.id
  returning * into v_order;

  return v_order;
end;
$$;

revoke all on function public.create_order_request(text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_request(text, text, jsonb, jsonb) to service_role;
