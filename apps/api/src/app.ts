import {createServer} from 'node:http';
import {HEALTH_PATH, type HealthResponse, type ApiError} from '@agent-lab/contracts';

export function createApp() {
  return createServer((req,res)=>{
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    const send = (status: number, value: HealthResponse | ApiError) => {
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    };
    if ((path === HEALTH_PATH || path === '/health') && req.method === 'GET') {
      send(200, {status:'ok'});
      return;
    }
    send(404, {code:'NOT_FOUND',message:'Route not found'});
  });
}
