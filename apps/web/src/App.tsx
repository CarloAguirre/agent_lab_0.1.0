import {useEffect,useRef,useState,type FormEvent} from 'react';
import {isServiceType,type Service,type QuoteResponse} from '@agent-lab/contracts';
import {fetchHealth} from './api/health';
import {fetchServices,previewQuote} from './api/quotes';
import './quote.css';

const currency=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const money=(value:number)=>currency.format(value);
const message=(error:unknown,fallback:string)=>error instanceof Error?error.message:fallback;

export default function App(){
  const [status,setStatus]=useState('Comprobando API…');
  const [services,setServices]=useState<Service[]>([]);
  const [catalogLoading,setCatalogLoading]=useState(true);
  const [catalogError,setCatalogError]=useState('');
  const [catalogAttempt,setCatalogAttempt]=useState(0);
  const [service,setService]=useState('');
  const [quantity,setQuantity]=useState('1');
  const [discount,setDiscount]=useState('0');
  const [calculating,setCalculating]=useState(false);
  const [quoteError,setQuoteError]=useState('');
  const [quote,setQuote]=useState<QuoteResponse|null>(null);
  const request=useRef<AbortController|null>(null);

  useEffect(()=>{
    const controller=new AbortController();
    fetchHealth(controller.signal).then(()=>{if(!controller.signal.aborted)setStatus('API conectada')})
      .catch(()=>{if(!controller.signal.aborted)setStatus('API no disponible')});
    return ()=>controller.abort();
  },[]);

  useEffect(()=>{
    const controller=new AbortController();
    setCatalogLoading(true);setCatalogError('');
    fetchServices(controller.signal).then(data=>{
      if(controller.signal.aborted)return;
      setServices(data);
      setService(previous=>data.some(item=>item.type===previous)?previous:data[0]?.type??'');
    }).catch(error=>{
      if(!controller.signal.aborted)setCatalogError(message(error,'No se pudo cargar el catálogo.'));
    }).finally(()=>{if(!controller.signal.aborted)setCatalogLoading(false)});
    return ()=>controller.abort();
  },[catalogAttempt]);

  useEffect(()=>()=>request.current?.abort(),[]);

  async function calculate(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(request.current||catalogLoading||catalogError||!isServiceType(service))return;
    const controller=new AbortController();
    request.current=controller;
    setCalculating(true);setQuoteError('');setQuote(null);
    try{
      const result=await previewQuote({service,quantity:Number(quantity),discountPercent:Number(discount)},controller.signal);
      if(!controller.signal.aborted)setQuote(result);
    }catch(error){
      if(!controller.signal.aborted)setQuoteError(message(error,'No se pudo calcular la cotización.'));
    }finally{
      if(request.current===controller){
        request.current=null;
        if(!controller.signal.aborted)setCalculating(false);
      }
    }
  }

  const selected=services.find(item=>item.type===service);
  return <main className="quote-shell">
    <header className="quote-header">
      <div><span className="quote-eyebrow">Agent Lab · Cotizador Express</span>
        <h1>Calcula tu cotización</h1>
        <p>Selecciona un servicio y consulta el precio final en pesos chilenos.</p></div>
      <section className="health-indicator" aria-label="Estado de conexión"><span className={status==='API conectada'?'health-dot connected':'health-dot'}/><span role="status">{status}</span></section>
    </header>

    <section aria-labelledby="catalog-title" className="catalog-section">
      <h2 id="catalog-title">Servicios disponibles</h2>
      {catalogLoading?<p role="status">Cargando servicios…</p>:catalogError?
        <div className="quote-error" role="alert">{catalogError} <button type="button" className="retry-button" onClick={()=>setCatalogAttempt(n=>n+1)}>Reintentar</button></div>:
        <div className="service-grid">{services.map(item=><article key={item.type} className={'service-card'+(item.type===service?' selected':'')}>
          <h3>{item.label}</h3><strong>{money(item.unitPrice)}</strong><span>por unidad</span>
        </article>)}</div>}
    </section>

    <div className="quote-grid">
      <section className="quote-panel" aria-labelledby="form-title">
        <h2 id="form-title">Configura tu servicio</h2>
        <form onSubmit={calculate}>
          <fieldset disabled={catalogLoading||!!catalogError||calculating}>
            <label htmlFor="service">Servicio</label>
            <select id="service" value={service} required onChange={e=>setService(e.target.value)}>
              <option value="" disabled>Selecciona un servicio</option>
              {services.map(item=><option key={item.type} value={item.type}>{item.label} — {money(item.unitPrice)}</option>)}
            </select>
            <div className="quote-fields">
              <div><label htmlFor="quantity">Cantidad</label><input id="quantity" type="number" min={1} max={100} step={1} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></div>
              <div><label htmlFor="discount">Descuento (%)</label><input id="discount" type="number" min={0} max={20} step={1} required value={discount} onChange={e=>setDiscount(e.target.value)}/></div>
            </div>
            {selected&&<p className="unit-price">Tarifa unitaria: <strong>{money(selected.unitPrice)}</strong></p>}
            <button className="calculate-button" type="submit" disabled={!selected||calculating}>{calculating?'Calculando…':'Calcular'}</button>
          </fieldset>
        </form>
        {quoteError&&<p className="quote-error" role="alert">{quoteError}</p>}
      </section>
      <section className="quote-panel quote-summary" aria-labelledby="summary-title">
        <h2 id="summary-title">Resumen de cotización</h2>
        {calculating?<p role="status">Calculando tu cotización…</p>:quote?
          <dl className="quote-breakdown">
            <div><dt>Subtotal</dt><dd>{money(quote.subtotal)}</dd></div>
            <div><dt>Descuento</dt><dd>{money(quote.discount)}</dd></div>
            <div className="quote-total"><dt>Total CLP</dt><dd>{money(quote.total)}</dd></div>
          </dl>:<p className="quote-empty">Completa los datos y presiona Calcular para consultar el desglose.</p>}
      </section>
    </div>
    <footer className="quote-footer">Cotizador Express · Valores calculados por la API en CLP</footer>
  </main>;
}
