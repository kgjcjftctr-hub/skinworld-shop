# Envío gratis: cálculo del monto mínimo

Fecha del cálculo: 27 de noviembre de 2026. El monto vive en `ENVIO_GRATIS_DESDE` (`src/lib/envio.ts`).

## Datos usados

- **Costo y precio de cada producto:** `skinworld_precios_mepiel_y_skinworld.xlsx` (descargas de la dueña):
  costo MEPIEL con IVA (`supplier_cost`, lista 2026 del 20/10/2026) y precio Skinworld con IVA.
  1,662 de 1,731 productos tienen los dos datos. Coincide con las facturas reales: Isdin SPF30 Hydro
  Oil $475.14, Novophane Shampoo 200 Ml $360.15, Eye Correct Duo $1,132.00.
- **Envío:** mandar un pedido a domicilio le cuesta a la dueña $120 (dicho por la dueña). Se toma
  completo como costo, sin acreditar IVA, para quedar del lado seguro.
- **Recoger en el consultorio:** MEPIEL entrega sin costo en compras de más de $3,000 (dicho por la
  dueña), así que recoger no le cuesta envío a la tienda si las compras a MEPIEL se juntan.
- **Comisión de Stripe:** 3.6 % + $3 por cobro (más IVA, que se acredita).

## Fórmula

Ganancia sin IVA de un pedido de productos por `P` (con IVA) con margen `m = (precio − costo) / precio`,
cuando la tienda paga el envío:

    ganancia = P · m / 1.16 − (0.036 · P + 3) − 120

No hay pérdida cuando `m ≥ (123 / P + 0.036) · 1.16`.

## Resultado

| Envío gratis desde | Margen mínimo sin pérdida | Productos que no pierden | Ganancia con margen 30 % | Con margen 20 % |
|---:|---:|---:|---:|---:|
| $800 | 22.0 % | 87.7 % | $55 | −$14 |
| $1,000 | 18.4 % | 98.7 % | $100 | $13 |
| $1,200 | 16.1 % | 99.2 % | $144 | $41 |
| **$1,500** | **13.7 %** | **99.2 %** | **$211** | **$82** |
| $2,000 | 11.3 % | 99.2 % | $322 | $150 |

Margen típico del catálogo: mediana 30 %, ponderado por precio 30.2 %; el 90 % tiene 20 % o más.
Precio mediano de un producto: $686 (promedio $771). Dos productos medianos suman $1,372.

**Elegido: $1,500.** Ningún pedido pierde dinero salvo los armados sólo con los 13 productos de
margen menor a 13.7 %. Un pedido típico deja unos $211 aunque la tienda pague el envío, y el monto
queda arriba de dos productos medianos, así que invita a sumar uno más.

## Productos con margen muy bajo (pierden con cualquier envío gratis)

S-retises Nanopeel 1 % 15 G (0.1 %, prácticamente a costo), la línea Pilexil (7.9–9.0 %),
Leti AT4 (9.2–10.5 %) y Eucerin HF +elasticity Night Care (9.0 %). Con la comisión de Stripe casi
no dejan ganancia aun cobrando el envío; conviene revisar su precio.
