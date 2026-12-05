import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../dist/app.js';

async function start(t) {
  const app = createApp();
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => app.close(error => error ? reject(error) : resolve())));
  return 'http://127.0.0.1:' + app.address().port;
}
const post = (base, input) => fetch(base + '/api/quotes/preview', {
  method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input)
});
async function expectQuote(base, input, expected) {
  const response = await post(base, input);
  assert.equal(response.status, 200, JSON.stringify(input));
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), expected, JSON.stringify(input));
}
const basic = {service:'basico',quantity:2,discountPercent:10};

test('regression: discover catalog, calculate, recalculate and preserve original price', async t => {
  const base = await start(t);
  const catalog = await fetch(base + '/api/services');
  assert.equal(catalog.status, 200);
  assert.deepEqual(await catalog.json(), [
    {type:'basico',label:'Básico',unitPrice:10000},
    {type:'estandar',label:'Estándar',unitPrice:20000},
    {type:'premium',label:'Premium',unitPrice:35000}
  ]);
  await expectQuote(base,basic,{subtotal:20000,discount:2000,total:18000});
  await expectQuote(base,{service:'premium',quantity:100,discountPercent:0},
    {subtotal:3500000,discount:0,total:3500000});
  await expectQuote(base,{service:'estandar',quantity:3,discountPercent:7},
    {subtotal:60000,discount:4200,total:55800});
  await expectQuote(base,basic,{subtotal:20000,discount:2000,total:18000});
});

test('regression: inclusive quantity and discount boundaries across all services', async t => {
  const base = await start(t);
  // Explicit expected amounts, independent from the application price table.
  const examples = [
    ['basico',10000,8000,1000000,800000],
    ['estandar',20000,16000,2000000,1600000],
    ['premium',35000,28000,3500000,2800000]
  ];
  for (const [service,min,discountedMin,max,discountedMax] of examples) {
    await expectQuote(base,{service,quantity:1,discountPercent:0},
      {subtotal:min,discount:0,total:min});
    await expectQuote(base,{service,quantity:1,discountPercent:20},
      {subtotal:min,discount:min-discountedMin,total:discountedMin});
    await expectQuote(base,{service,quantity:100,discountPercent:0},
      {subtotal:max,discount:0,total:max});
    await expectQuote(base,{service,quantity:100,discountPercent:20},
      {subtotal:max,discount:max-discountedMax,total:discountedMax});
  }
});

test('regression: invalid requests cannot produce quotes and do not poison subsequent calculations', async t => {
  const base = await start(t);
  const invalid = [null, [], 42, 'quote', {}, {service:'basico',quantity:2},
    {quantity:2,discountPercent:10},{service:'basico',discountPercent:10}];
  for (const service of ['unknown','BASICO','',null,1,true,{},[]]) invalid.push({...basic,service});
  for (const quantity of [0,-1,101,1.5,'2','',null,true,{},[]]) invalid.push({...basic,quantity});
  for (const discountPercent of [-1,21,0.5,'10','',null,false,{},[]]) invalid.push({...basic,discountPercent});
  for (const input of invalid) {
    const response = await post(base,input);
    assert.equal(response.status,400,JSON.stringify(input));
    assert.match(response.headers.get('content-type'),/application\/json/);
    const error = await response.json();
    assert.equal(error.code,'INVALID_QUOTE_REQUEST');
    assert.equal(typeof error.message,'string');
    assert.equal(Object.hasOwn(error,'total'),false);
  }
  await expectQuote(base,basic,{subtotal:20000,discount:2000,total:18000});
  for (const path of ['/api/health','/health']) {
    const health = await fetch(base+path);
    assert.equal(health.status,200);
    assert.deepEqual(await health.json(),{status:'ok'});
  }
});

test('regression: simultaneous quotes remain independent', async t => {
  const base = await start(t);
  await Promise.all([
    expectQuote(base,basic,{subtotal:20000,discount:2000,total:18000}),
    expectQuote(base,{service:'premium',quantity:100,discountPercent:0},
      {subtotal:3500000,discount:0,total:3500000}),
    expectQuote(base,{service:'estandar',quantity:1,discountPercent:20},
      {subtotal:20000,discount:4000,total:16000})
  ]);
});
