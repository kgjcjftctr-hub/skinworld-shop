import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSTO_DE_ENVIO,
  ENVIO_GRATIS_DESDE,
  costoDeEnvio,
  esEntrega,
  faltaParaEnvioGratis,
} from '../src/lib/envio.ts';

test('el envío a domicilio cuesta la tarifa abajo del monto de envío gratis', () => {
  assert.equal(costoDeEnvio(0, 'domicilio'), COSTO_DE_ENVIO);
  assert.equal(costoDeEnvio(ENVIO_GRATIS_DESDE - 0.01, 'domicilio'), COSTO_DE_ENVIO);
});

test('desde el monto de envío gratis el envío a domicilio cuesta 0', () => {
  assert.equal(costoDeEnvio(ENVIO_GRATIS_DESDE, 'domicilio'), 0);
  assert.equal(costoDeEnvio(ENVIO_GRATIS_DESDE + 500, 'domicilio'), 0);
});

test('recoger en el consultorio nunca cobra envío', () => {
  assert.equal(costoDeEnvio(1, 'recoger'), 0);
  assert.equal(costoDeEnvio(ENVIO_GRATIS_DESDE + 1, 'recoger'), 0);
});

test('lo que falta para el envío gratis no baja de cero ni deja centavos sueltos', () => {
  assert.equal(faltaParaEnvioGratis(ENVIO_GRATIS_DESDE - 100.1), 100.1);
  assert.equal(faltaParaEnvioGratis(ENVIO_GRATIS_DESDE), 0);
  assert.equal(faltaParaEnvioGratis(ENVIO_GRATIS_DESDE * 2), 0);
});

test('sólo se aceptan las dos formas de entrega conocidas', () => {
  assert.ok(esEntrega('domicilio'));
  assert.ok(esEntrega('recoger'));
  assert.ok(!esEntrega('express'));
  assert.ok(!esEntrega(undefined));
});
