import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../dist/app.js';

async function start(t) {
  const app=createApp();
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise((resolve,reject)=>app.close(error=>error?reject(error):resolve())));
  return 'http://127.0.0.1:'+app.address().port;
}
const valid={service:'basico',quantity:2,discountPercent:10};
const post=(base,body)=>fetch(base+'/api/quotes/preview',{
  method:'POST',headers:{'Content-Type':'application/json'},body
});

test('GET /api/services returns the complete fixed-price catalog',async t=>{
  const base=await start(t);
  const r=await fetch(base+'/api/services');
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/application\/json/);
  assert.deepEqual(await r.json(),[
    {type:'basico',label:'Básico',unitPrice:10000},
    {type:'estandar',label:'Estándar',unitPrice:20000},
    {type:'premium',label:'Premium',unitPrice:35000},
  ]);
});

test('POST /api/quotes/preview returns the exact monetary breakdown',async t=>{
  const base=await start(t);
  const r=await post(base,JSON.stringify(valid));
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/application\/json/);
  assert.deepEqual(await r.json(),{subtotal:20000,discount:2000,total:18000});
  const max=await post(base,JSON.stringify({service:'premium',quantity:100,discountPercent:0}));
  assert.equal(max.status,200);
  assert.deepEqual(await max.json(),{subtotal:3500000,discount:0,total:3500000});
});

test('invalid quote values return controlled JSON 400 responses',async t=>{
  const base=await start(t);
  for(const input of [null,[],{}, {...valid,service:'unknown'}, {...valid,quantity:0},
    {...valid,quantity:101},{...valid,quantity:1.5},{...valid,quantity:'2'},
    {...valid,discountPercent:21},{...valid,discountPercent:-1},{...valid,discountPercent:'10'},
    {service:'basico',quantity:2}]) {
    const r=await post(base,JSON.stringify(input));
    assert.equal(r.status,400);
    assert.match(r.headers.get('content-type'),/application\/json/);
    const error=await r.json();
    assert.equal(error.code,'INVALID_QUOTE_REQUEST');
    assert.equal(typeof error.message,'string');
  }
});

test('malformed, empty and oversized JSON bodies are rejected without breaking health',async t=>{
  const base=await start(t);
  for(const body of ['','{bad JSON','{"service":',' '.repeat(16385)+JSON.stringify(valid)]) {
    const r=await post(base,body);
    assert.equal(r.status,400);
    assert.equal((await r.json()).code,'INVALID_JSON');
  }
  for(const path of ['/api/health','/health']) {
    const r=await fetch(base+path);
    assert.equal(r.status,200);
    assert.deepEqual(await r.json(),{status:'ok'});
  }
  const good=await post(base,JSON.stringify(valid));
  assert.equal(good.status,200);
  assert.equal((await good.json()).total,18000);
});

test('unrecognized routes and unsupported methods retain 404 behavior',async t=>{
  const base=await start(t);
  for(const [path,method] of [['/api/services','POST'],['/api/quotes/preview','GET'],['/missing','GET']]) {
    const r=await fetch(base+path,{method});
    assert.equal(r.status,404);
    assert.equal((await r.json()).code,'NOT_FOUND');
  }
});
