import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Entrega } from '@/lib/envio';

export interface ShippingAddress {
  nombre: string;
  telefono: string;
  codigoPostal: string;
  estado: string;
  municipio: string;
  colonia: string;
  calle: string;
  numeroExterior: string;
  numeroInterior: string;
  referencias: string;
}

export const emptyShippingAddress: ShippingAddress = {
  nombre: '',
  telefono: '',
  codigoPostal: '',
  estado: '',
  municipio: '',
  colonia: '',
  calle: '',
  numeroExterior: '',
  numeroInterior: '',
  referencias: '',
};

const REQUIRED_FIELDS: (keyof ShippingAddress)[] = [
  'nombre',
  'telefono',
  'codigoPostal',
  'estado',
  'municipio',
  'colonia',
  'calle',
  'numeroExterior',
];

/** Para recoger en el consultorio sólo hace falta saber quién recoge. */
const REQUIRED_FIELDS_RECOGER: (keyof ShippingAddress)[] = ['nombre', 'telefono'];

export function isShippingAddressComplete(address: ShippingAddress, entrega: Entrega = 'domicilio'): boolean {
  const campos = entrega === 'recoger' ? REQUIRED_FIELDS_RECOGER : REQUIRED_FIELDS;
  return campos.every((field) => address[field].trim().length > 0);
}

interface ShippingAddressStore {
  address: ShippingAddress;
  entrega: Entrega;
  setEntrega: (entrega: Entrega) => void;
  setAddress: (address: ShippingAddress) => void;
  updateField: (field: keyof ShippingAddress, value: string) => void;
  clearAddress: () => void;
}

export const useShippingAddress = create<ShippingAddressStore>()(
  persist(
    (set) => ({
      address: emptyShippingAddress,
      entrega: 'domicilio',
      setEntrega: (entrega) => set({ entrega }),
      setAddress: (address) => set({ address }),
      updateField: (field, value) =>
        set((state) => ({ address: { ...state.address, [field]: value } })),
      clearAddress: () => set({ address: emptyShippingAddress, entrega: 'domicilio' }),
    }),
    {
      name: 'skinworld-shipping-address',
      // Los datos de entrega sólo se conservan durante esta pestaña.
      // Borra también el almacenamiento persistente de versiones anteriores.
      storage: createJSONStorage(() => {
        localStorage.removeItem('skinworld-shipping-address');
        return sessionStorage;
      }),
    }
  )
);
