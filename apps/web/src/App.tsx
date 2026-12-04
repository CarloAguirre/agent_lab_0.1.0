import {useEffect,useState} from 'react';
import {fetchHealth} from './api/health';
export default function App(){
 const [status,setStatus]=useState('Comprobando API…');
 useEffect(()=>{
  const controller=new AbortController();
  fetchHealth(controller.signal).then(()=>{if(!controller.signal.aborted)setStatus('API conectada')}).catch(()=>{if(!controller.signal.aborted)setStatus('API no disponible')});
  return ()=>controller.abort();
 },[]);
 return <main style={{maxWidth:760,margin:'48px auto',padding:'0 24px',fontFamily:'system-ui,sans-serif'}}>
  <header><h1>Agent Lab</h1><p>Base de desarrollo del proyecto · v0.1.0</p></header>
  <section aria-labelledby="health"><h2 id="health">Estado de conexión</h2><p role="status">{status}</p></section>
  <p>Las funcionalidades del negocio se incorporarán mediante las actividades aprobadas de la EDT.</p>
 </main>;
}
