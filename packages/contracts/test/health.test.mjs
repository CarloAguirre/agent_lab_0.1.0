import test from 'node:test';
import assert from 'node:assert/strict';
import {HEALTH_PATH,isHealthResponse} from '../dist/index.js';
test('shared health contract validates unknown data',()=>{
  assert.equal(HEALTH_PATH,'/api/health');
  assert.equal(isHealthResponse({status:'ok'}),true);
  for (const x of [null,undefined,{}, {status:'error'}, 'ok', 1]) assert.equal(isHealthResponse(x),false);
});
