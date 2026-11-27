import type Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { getSupabase } from '@/lib/supabase';
import { origenSeguro } from '@/lib/sitio';
import { costoDeEnvio, esEntrega } from '@/lib/envio';
import { cantidadValida } from '@/lib/carrito';

interface ArticuloDelCarrito {
  id: string;
  cartQuantity?: number;
}

const REQUIRED_ADDRESS_FIELDS = [
  'nombre',
  'telefono',
  'codigoPostal',
  'estado',
  'municipio',
  'colonia',
  'calle',
  'numeroExterior',
];

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const cartItems: ArticuloDelCarrito[] = Array.isArray(body?.items)
    ? body.items.filter((item: unknown): item is ArticuloDelCarrito =>
        typeof item === 'object' && item !== null && typeof (item as ArticuloDelCarrito).id === 'string'
      )
    : [];
  const shippingAddress = body?.shippingAddress;
  // Sin dato, o con uno desconocido, el pedido se trata como envío a domicilio.
  const entrega = esEntrega(body?.entrega) ? body.entrega : 'domicilio';
  const recoger = entrega === 'recoger';

  if (cartItems.length === 0) {
    return NextResponse.json({ error: 'El carrito está vacío' }, { status: 400 });
  }

  // Para recoger en el consultorio sólo hace falta saber quién recoge.
  const camposRequeridos = recoger ? ['nombre', 'telefono'] : REQUIRED_ADDRESS_FIELDS;
  const missingField = camposRequeridos.find(
    (field) => !shippingAddress || !String(shippingAddress[field] ?? '').trim()
  );
  if (missingField) {
    return NextResponse.json(
      { error: recoger ? 'Falta el nombre o teléfono de quien recoge' : 'Falta completar la dirección de envío' },
      { status: 400 }
    );
  }

  // El código postal y el teléfono se validan aquí también, no sólo en el
  // formulario: con datos imposibles el paquete no se puede entregar.
  if (!recoger && !/^\d{5}$/.test(String(shippingAddress.codigoPostal).trim())) {
    return NextResponse.json({ error: 'El código postal debe tener 5 dígitos' }, { status: 400 });
  }
  const digitosDelTelefono = String(shippingAddress.telefono).replace(/\D/g, '');
  if (digitosDelTelefono.length < 10 || digitosDelTelefono.length > 13) {
    return NextResponse.json({ error: 'Revisa el teléfono: debe tener 10 dígitos' }, { status: 400 });
  }

  const origin = origenSeguro(request);

  // Stripe sólo acepta URLs absolutas para las imágenes; varias fotos del
  // catálogo se guardan como ruta del sitio (/images/...), así que las
  // completamos con el dominio y descartamos cualquier otra cosa.
  const imagenParaStripe = (image: string | null | undefined) => {
    if (!image) return undefined;
    if (/^https?:\/\//i.test(image)) return [image];
    if (image.startsWith('/')) return [`${origin}${image}`];
    return undefined;
  };

  const campo = (valor: unknown) => String(valor ?? '').trim().slice(0, 500);

  const supabase = getSupabase();
  const ids = cartItems.map((item) => item.id).filter(Boolean);
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, description, image, price_with_iva, in_stock')
    .in('id', ids);

  if (error || !products) {
    console.error('Checkout product lookup failed:', error);
    return NextResponse.json({ error: 'Error al validar los productos' }, { status: 500 });
  }

  // Los precios y disponibilidad SIEMPRE se toman de la base de datos,
  // nunca de lo que mande el cliente, para evitar manipulación de precios.
  // En centavos, para que la regla del envío gratis no dependa de redondeos.
  let subtotalCentavos = 0;
  const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  const noDisponibles: string[] = [];

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.id);
    // Un producto agotado, borrado o sin precio de venta no se cobra (y nunca
    // en $0). Se le dice al cliente cuál es en vez de quitarlo sin avisar.
    const unitAmount = Math.round(Number(product?.price_with_iva) * 100);
    if (!product || !product.in_stock || !Number.isFinite(unitAmount) || unitAmount <= 0) {
      noDisponibles.push(product?.name ?? 'Un producto que ya no está en la tienda');
      continue;
    }

    const quantity = cantidadValida(item.cartQuantity);
    subtotalCentavos += unitAmount * quantity;

    line_items.push({
      quantity,
      price_data: {
        currency: 'mxn',
        unit_amount: unitAmount,
        product_data: {
          name: product.name,
          description: product.description ? product.description.slice(0, 500) : undefined,
          images: imagenParaStripe(product.image),
          // Para saber qué producto es cada renglón al guardar el pedido y
          // pedírselo a MEPIEL con su código.
          metadata: { product_id: product.id },
        },
      },
    });
  }

  if (noDisponibles.length > 0) {
    return NextResponse.json(
      {
        error: `Ya no está disponible: ${noDisponibles.join(', ')}. Quítalo del carrito para continuar.`,
        noDisponibles,
      },
      { status: 409 }
    );
  }

  // El envío se calcula aquí con la misma regla que muestra el carrito; lo que
  // mande el navegador como total no cuenta. Si es gratis no se agrega renglón.
  const envio = costoDeEnvio(subtotalCentavos / 100, entrega);
  if (envio > 0) {
    line_items.push({
      quantity: 1,
      price_data: {
        currency: 'mxn',
        unit_amount: Math.round(envio * 100),
        product_data: { name: 'Envío' },
      },
    });
  }

  try {
    const stripe = getStripe();
    // Sin `payment_method_types`, Stripe muestra automáticamente todos los
    // métodos habilitados en el Dashboard (tarjetas, Apple Pay, Google Pay, etc.).
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      // Cada dato va en su propia llave: Stripe corta cualquier valor de más
      // de 500 caracteres, y una dirección larga completa rebasaba ese límite
      // cuando se mandaba como un solo texto.
      metadata: recoger
        ? {
            entrega: 'recoger',
            envio_nombre: campo(shippingAddress.nombre),
            envio_telefono: campo(shippingAddress.telefono),
          }
        : {
            entrega: 'domicilio',
            envio_nombre: campo(shippingAddress.nombre),
            envio_telefono: campo(shippingAddress.telefono),
            envio_cp: campo(shippingAddress.codigoPostal),
            envio_estado: campo(shippingAddress.estado),
            envio_municipio: campo(shippingAddress.municipio),
            envio_colonia: campo(shippingAddress.colonia),
            envio_calle: campo(shippingAddress.calle),
            envio_numero_exterior: campo(shippingAddress.numeroExterior),
            envio_numero_interior: campo(shippingAddress.numeroInterior),
            envio_referencias: campo(shippingAddress.referencias),
          },
      success_url: `${origin}/pedido-confirmado?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/carrito`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout session error:', err);
    return NextResponse.json({ error: 'Error al iniciar el pago' }, { status: 500 });
  }
}
