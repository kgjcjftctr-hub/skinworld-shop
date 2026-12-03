/**
 * Franja de avisos de la tienda: va arriba del encabezado en todas las
 * páginas. En el inicio la oculta el CSS (ver .sw-barra-avisos en
 * styles/globals.css), así el servidor y el navegador pintan lo mismo.
 */
export function BarraDeAvisos() {
  return (
    <div className="sw-barra-avisos bg-sw-pink-soft">
      <p className="sw-container flex justify-center gap-x-6 py-2 text-center text-sw-xs font-medium text-sw-ink">
        <span className="hidden sm:inline">Precios en pesos mexicanos (MXN)</span>
        <span>Productos 100% originales</span>
      </p>
    </div>
  );
}
