/**
 * Punto de recolección: el consultorio donde el cliente puede recoger su
 * pedido sin pagar envío. La dirección es la que trae la factura de MEPIEL,
 * confirmada por la dueña; el horario es el del consultorio.
 */
import { DRA_KARINA } from '@/lib/dra-karina';

export const CONSULTORIO = {
  nombre: 'Grupo Médico Pediátrico Lomas de Chapultepec',
  direccion: 'Acueducto Río Hondo 30, piso 3, Lomas Virreyes, Miguel Hidalgo, CP 11000, Ciudad de México',
  horario: DRA_KARINA.consultorio.horario,
  telefono: DRA_KARINA.consultorio.telefono,
  /** Días que el pedido espera en el consultorio desde que se avisa que está listo. */
  diasParaRecoger: 30,
} as const;
