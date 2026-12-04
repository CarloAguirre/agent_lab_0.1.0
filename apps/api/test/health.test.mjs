import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../dist/app.js';
import {HEALTH_PATH,isHealthResponse} from '@agent-lab/contracts';
test('HTTP health and not-found behavior',async t=>{
 const app=createApp();
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise((resolve,reject)=>app.close(error=>error?reject(error):resolve())));
 const base='http://127.0.0.1:'+app.address().port;
 for(const path of [HEALTH_PATH,'/health']){
  const response=await fetch(base+path);
  assert.equal(response.status,200);
  assert.match(response.headers.get('content-type'),/application\/json/);
  assert.ok(isHealthResponse(await response.json()));
 }
 const missing=await fetch(base+'/not-found');
 assert.equal(missing.status,404);
 assert.equal((await missing.json()).code,'NOT_FOUND');
 const invalid=await fetch(base+HEALTH_PATH,{method:'POST'});
 assert.equal(invalid.status,404);
});
