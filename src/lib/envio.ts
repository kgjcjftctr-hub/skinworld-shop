/**
 * Reglas de envío. El carrito las muestra y el pago las cobra con las mismas
 * funciones; cambiar un número aquí cambia ambos. Los montos llevan IVA
 * incluido, igual que los productos.
 */

/** Tarifa a domicilio: lo que cuesta mandar un pedido, a cualquier destino. */
export const COSTO_DE_ENVIO = 120;

/**
 * A partir de este subtotal de productos (con IVA, sin envío) el envío a
 * domicilio es gratis. El cálculo que lo respalda está en
 * docs/envio-gratis.md.
 */
export const ENVIO_GRATIS_DESDE = 1500;

/** Cómo recibe el cliente su pedido. */
export type Entrega = 'domicilio' | 'recoger';

export function esEntrega(valor: unknown): valor is Entrega {
  return valor === 'domicilio' || valor === 'recoger';
}

/** Lo que se cobra de envío para un subtotal de productos con IVA. */
export function costoDeEnvio(subtotal: number, entrega: Entrega): number {
  if (entrega === 'recoger') return 0;
  return subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_DE_ENVIO;
}

/** Cuánto le falta al carrito para el envío gratis (0 si ya lo tiene). */
export function faltaParaEnvioGratis(subtotal: number): number {
  return Math.max(0, Math.round((ENVIO_GRATIS_DESDE - subtotal) * 100) / 100);
}
