import test from 'node:test';
import assert from 'node:assert/strict';
import { listServices, calculateQuote } from '../dist/quote.js';

test('catalog exposes the three fixed CLP rates without sharing mutable entries',()=>{
  const expected = [
    {type:'basico',label:'Básico',unitPrice:10000},
    {type:'estandar',label:'Estándar',unitPrice:20000},
    {type:'premium',label:'Premium',unitPrice:35000},
  ];
  const catalog = listServices();
  assert.deepEqual(catalog,expected);
  catalog[0].unitPrice = 0;
  catalog.pop();
  assert.deepEqual(listServices(),expected);
  assert.equal(calculateQuote({service:'basico',quantity:1,discountPercent:0}).total,10000);
});

test('calculates subtotal, discount and total at the fixed rates',()=>{
  const examples = [
    [{service:'basico',quantity:2,discountPercent:10},{subtotal:20000,discount:2000,total:18000}],
    [{service:'estandar',quantity:3,discountPercent:7},{subtotal:60000,discount:4200,total:55800}],
    [{service:'premium',quantity:100,discountPercent:0},{subtotal:3500000,discount:0,total:3500000}],
    [{service:'premium',quantity:1,discountPercent:20},{subtotal:35000,discount:7000,total:28000}],
  ];
  for(const [input,expected] of examples) assert.deepEqual(calculateQuote(input),expected);
});

test('calculation accepts inclusive boundaries and integer percentage steps',()=>{
  for(const [service,rate] of [['basico',10000],['estandar',20000],['premium',35000]]) {
    for(const quantity of [1,100]) {
      for(const discountPercent of [0,1,19,20]) {
        const subtotal=rate*quantity;
        const discount=Math.round(subtotal*discountPercent/100);
        const result=calculateQuote({service,quantity,discountPercent});
        assert.deepEqual(result,{subtotal,discount,total:subtotal-discount});
        assert.ok(Object.values(result).every(Number.isInteger));
      }
    }
  }
});

test('rejects invalid inputs without coercion',()=>{
  const valid={service:'basico',quantity:2,discountPercent:10};
  const invalid=[null,undefined,{},[],{...valid,service:'unknown'},
    {service:'basico',quantity:2},{...valid,service:1}];
  for(const quantity of [0,101,-1,1.5,'2',null,NaN,Infinity,true]) invalid.push({...valid,quantity});
  for(const discountPercent of [-1,21,0.5,'10',null,NaN,Infinity,false]) invalid.push({...valid,discountPercent});
  for(const input of invalid) assert.throws(()=>calculateQuote(input),TypeError);
});

test('same immutable input produces independent equal results',()=>{
  const input=Object.freeze({service:'estandar',quantity:5,discountPercent:15});
  const first=calculateQuote(input);
  assert.deepEqual(first,{subtotal:100000,discount:15000,total:85000});
  first.total=0;
  assert.deepEqual(calculateQuote(input),{subtotal:100000,discount:15000,total:85000});
  assert.deepEqual(input,{service:'estandar',quantity:5,discountPercent:15});
});
