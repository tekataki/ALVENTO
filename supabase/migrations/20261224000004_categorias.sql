-- ─────────────────────────────────────────────────────────────────────────────
-- Drop 002: se suman sudaderas y chaquetas a las categorías de la tienda.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.products drop constraint products_category_check;
alter table public.products
  add constraint products_category_check
  check (category in ('hoodies', 'pants', 'sudaderas', 'playeras', 'chaquetas'));
