import test from 'node:test';
import assert from 'node:assert/strict';
import {SERVICE_TYPES,isServiceType,isQuoteRequest} from '../dist/index.js';

const valid = {service:'basico',quantity:2,discountPercent:10};

test('shared service identifiers are stable and reject unknown values',()=>{
  assert.deepEqual(SERVICE_TYPES,['basico','estandar','premium']);
  for(const service of SERVICE_TYPES) assert.equal(isServiceType(service),true);
  for(const service of ['unknown','BASICO','',null,undefined,1,{},[]]) {
    assert.equal(isServiceType(service),false);
    assert.equal(isQuoteRequest({...valid,service}),false);
  }
});

test('quote requests accept every service and inclusive integer boundaries',()=>{
  for(const service of SERVICE_TYPES) {
    for(const quantity of [1,2,100]) {
      for(const discountPercent of [0,10,20]) {
        assert.equal(isQuoteRequest({service,quantity,discountPercent}),true);
      }
    }
  }
});

test('quote requests reject invalid types and out-of-range quantities without coercion',()=>{
  for(const quantity of [0,-1,101,1.5,'2','',null,undefined,true,NaN,Infinity,-Infinity,{},[]]) {
    assert.equal(isQuoteRequest({...valid,quantity}),false);
  }
});

test('quote requests reject invalid types and out-of-range discounts without coercion',()=>{
  for(const discountPercent of [-1,21,0.5,'10','',null,undefined,false,NaN,Infinity,-Infinity,{},[]]) {
    assert.equal(isQuoteRequest({...valid,discountPercent}),false);
  }
});

test('quote requests reject missing fields, non-objects and inherited fields',()=>{
  for(const value of [null,undefined,[],42,'quote',{}, {service:'basico'},
    {service:'basico',quantity:2},{quantity:2,discountPercent:10},
    Object.create(valid),Object.assign([] ,valid)]) {
    assert.equal(isQuoteRequest(value),false);
  }
});
