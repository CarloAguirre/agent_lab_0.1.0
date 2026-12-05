import {SERVICE_TYPES,isServiceType,isQuoteRequest,type Service,type QuoteRequest,type QuoteResponse} from '@agent-lab/contracts';

function record(value:unknown):value is Record<string,unknown>{
  return typeof value==='object' && value!==null && !Array.isArray(value);
}
function pesos(value:unknown):value is number{
  return typeof value==='number' && Number.isSafeInteger(value) && value>=0;
}
function isService(value:unknown):value is Service{
  return record(value) && isServiceType(value.type) &&
    typeof value.label==='string' && value.label.trim().length>0 && pesos(value.unitPrice);
}
function isQuoteResponse(value:unknown):value is QuoteResponse{
  return record(value) && pesos(value.subtotal) && pesos(value.discount) && pesos(value.total);
}
async function readJson(response:Response, fallback:string):Promise<unknown>{
  if(!response.ok){
    const error:unknown=await response.json().catch(()=>null);
    throw new Error(record(error)&&typeof error.message==='string'?error.message:fallback);
  }
  try{return await response.json()}catch{throw new Error('La API devolvió una respuesta no válida.');}
}

export async function fetchServices(signal?:AbortSignal):Promise<Service[]>{
  const data=await readJson(await fetch('/api/services',{signal}),'No fue posible cargar los servicios.');
  if(!Array.isArray(data)||!data.every(isService)||data.length!==SERVICE_TYPES.length||
    new Set(data.map(service=>service.type)).size!==SERVICE_TYPES.length){
    throw new Error('El catálogo recibido no es válido.');
  }
  return data;
}

export async function previewQuote(input:QuoteRequest,signal?:AbortSignal):Promise<QuoteResponse>{
  if(!isQuoteRequest(input))throw new Error('Revisa los datos de la cotización.');
  const data=await readJson(await fetch('/api/quotes/preview',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal
  }),'No fue posible calcular la cotización.');
  if(!isQuoteResponse(data))throw new Error('La respuesta de cotización no es válida.');
  return data;
}
