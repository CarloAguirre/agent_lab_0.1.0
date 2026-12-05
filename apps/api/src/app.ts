import {createServer, type IncomingMessage} from 'node:http';
import {HEALTH_PATH, isQuoteRequest, type HealthResponse, type ApiError, type Service, type QuoteResponse} from '@agent-lab/contracts';
import {listServices, calculateQuote} from './quote.js';

// Small JSON requests only. Drain oversized bodies without retaining their contents.
const MAX_BODY_BYTES = 16 * 1024;
async function readQuoteBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes <= MAX_BODY_BYTES) chunks.push(buffer);
    else chunks.length = 0;
  }
  if (bytes > MAX_BODY_BYTES) throw new Error('Request body too large');
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

export function createApp() {
  return createServer(async (req,res)=>{
    const send = (status: number, value: HealthResponse | ApiError | Service[] | QuoteResponse) => {
      if (res.destroyed || res.writableEnded) return;
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    };
    let path: string;
    try {
      path = new URL(req.url ?? '/', 'http://localhost').pathname;
    } catch {
      send(400, {code:'INVALID_REQUEST',message:'Invalid request URL'});
      return;
    }
    if ((path === HEALTH_PATH || path === '/health') && req.method === 'GET') {
      send(200, {status:'ok'});
      return;
    }
    if (path === '/api/services' && req.method === 'GET') {
      send(200, listServices());
      return;
    }
    if (path === '/api/quotes/preview' && req.method === 'POST') {
      let input: unknown;
      try {
        input = await readQuoteBody(req);
      } catch {
        send(400, {code:'INVALID_JSON',message:'Expected a valid JSON body of at most 16 KiB'});
        return;
      }
      if (!isQuoteRequest(input)) {
        send(400, {code:'INVALID_QUOTE_REQUEST',message:'Invalid service, quantity or discountPercent'});
        return;
      }
      send(200, calculateQuote(input));
      return;
    }
    send(404, {code:'NOT_FOUND',message:'Route not found'});
  });
}
