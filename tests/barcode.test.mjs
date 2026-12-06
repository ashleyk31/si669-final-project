import test from 'node:test';
import assert from 'node:assert/strict';
import { lookupBarcode, isPlausibleBarcode, createScanGate } from '../src/kitchen/barcode.ts';

function fakeFetch(body, { ok = true } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return { ok, json: async () => body };
  };
  return { impl, calls };
}

test('demo barcode resolves without calling the network', async () => {
  const { impl, calls } = fakeFetch({});
  const product = await lookupBarcode(' 0000000000017 ', impl);
  assert.equal(product.name, 'Black beans');
  assert.equal(product.source, 'demo');
  assert.equal(product.barcode, '0000000000017');
  assert.equal(calls.length, 0);
});

test('Open Food Facts hit returns name and quantity', async () => {
  const { impl, calls } = fakeFetch({ status: 1, product: { product_name: 'Oat Milk', quantity: '1 L' } });
  const product = await lookupBarcode('012345678905', impl);
  assert.deepEqual(product, { barcode: '012345678905', name: 'Oat Milk', quantity: '1 L', source: 'openfoodfacts' });
  assert.match(calls[0].url, /world\.openfoodfacts\.org\/api\/v2\/product\/012345678905\.json/);
});

test('HTTP 200 with status 0 is not found', async () => {
  const { impl } = fakeFetch({ status: 0 });
  assert.equal(await lookupBarcode('012345678905', impl), null);
});

test('product without a name is not found', async () => {
  const { impl } = fakeFetch({ status: 1, product: {} });
  assert.equal(await lookupBarcode('012345678905', impl), null);
});

test('non-OK response is not found', async () => {
  const { impl } = fakeFetch({ status: 1, product: { product_name: 'X' } }, { ok: false });
  assert.equal(await lookupBarcode('012345678905', impl), null);
});

test('network failure is not found', async () => {
  const impl = async () => { throw new Error('offline'); };
  assert.equal(await lookupBarcode('012345678905', impl), null);
});

test('isPlausibleBarcode accepts 8, 12 or 13 digits only', () => {
  assert.equal(isPlausibleBarcode('012345678905'), true);
  assert.equal(isPlausibleBarcode('12345670'), true);
  assert.equal(isPlausibleBarcode('12ab'), false);
  assert.equal(isPlausibleBarcode('123'), false);
});

test('UPC-A and its EAN-13 form (leading 0) match the same demo product', async () => {
  const { impl, calls } = fakeFetch({});
  const product = await lookupBarcode('000000000017', impl);
  assert.equal(product?.name, 'Black beans');
  assert.equal(calls.length, 0);
});

test('scan gate lets only the first scan through until released', () => {
  const gate = createScanGate();
  assert.equal(gate.tryEnter(), true);
  assert.equal(gate.tryEnter(), false);
  gate.release();
  assert.equal(gate.tryEnter(), true);
});
