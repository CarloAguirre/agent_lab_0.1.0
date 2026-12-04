import {HEALTH_PATH,isHealthResponse,type HealthResponse} from '@agent-lab/contracts';
export async function fetchHealth(signal?:AbortSignal):Promise<HealthResponse>{
 const response=await fetch(HEALTH_PATH,{signal});
 if(!response.ok)throw new Error('API no disponible');
 const result:unknown=await response.json();
 if(!isHealthResponse(result))throw new Error('Respuesta no válida');
 return result;
}
