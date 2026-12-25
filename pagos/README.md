# Cobrar con tarjeta

Está programado y probado, pero **apagado**: falta que exista la cuenta de Stripe. Mientras tanto
los pedidos salen por WhatsApp como siempre y el botón de tarjeta ni aparece.

## Cómo funciona

1. La persona toca «Pagar con tarjeta» en el carrito.
2. La tienda manda a este servicio qué prendas, tallas y cantidades lleva, y su código.
3. El servicio calcula el total con los precios de `src/data/commercial.ts` (nunca con los que
   mande la página) y le pide a Stripe una página de pago.
4. La persona paga en la página de Stripe. Aquí nunca se ve ni se guarda una tarjeta.
5. Regresa a la tienda con «Pago recibido» y tú ves el pago, su dirección, su teléfono y el atleta
   que la trajo en la app de Stripe.

## Lo que solo puede hacer Dalí

- [ ] Abrir la cuenta en stripe.com con sus datos y su RFC, y registrar la CLABE donde quiere recibir
      el dinero. (Es una **cuenta de banco para recibir**, no una tarjeta.)
- [ ] Confirmar los precios. Con precio de muestra el servicio se niega a cobrar.
- [ ] Decidir el envío: fijo (se suma solo) o cotizado aparte por WhatsApp.
- [ ] Avisar en la tienda cómo son los cambios y las devoluciones antes de cobrar en línea.

## Conectarlo

En una terminal, dentro de la carpeta `pagos`:

```bash
npx wrangler login                          # abre Cloudflare en el navegador
npx wrangler secret put STRIPE_SECRET_KEY   # pega ahí la llave; no se guarda en ningún archivo
npx wrangler deploy                         # al final dice la dirección del servicio
```

Empieza con la llave de **prueba** (`sk_test_…`) y paga con la tarjeta de prueba de Stripe
`4242 4242 4242 4242`. Cuando todo salga bien, repite el segundo paso con la llave real.

Después, en GitHub → Settings → Secrets and variables → Actions → Variables, crea
`NEXT_PUBLIC_PAGOS_URL` con esa dirección y vuelve a publicar la tienda. El botón aparece solo.

- Envío fijo: `ENVIO_CENTAVOS` en `wrangler.jsonc` (`"9900"` = $99). Vacío = se cotiza aparte.
- Si cambia el dominio de la tienda, cambia `SITIO`: solo se aceptan cobros desde ahí.

## Antes de prenderlo

- La tienda no descuenta existencias sola: después de cada venta hay que bajar el número en
  `src/data/commercial.ts` y volver a publicar. La página de pago caduca a los 45 minutos para que
  nadie aparte una pieza todo el día.
- La **llave secreta** nunca va en el código, en un chat ni en las variables `NEXT_PUBLIC_*`.
- Con el pago activo, un pedido con prendas sin precio sigue saliendo por WhatsApp.

Pruebas: `tests/unit/pagos.test.ts`.
