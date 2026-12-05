import {useEffect,useRef,useState,type FormEvent} from 'react';
import {isServiceType,isQuoteRequest,type Service,type QuoteRequest,type QuoteResponse} from '@agent-lab/contracts';
import {fetchHealth} from './api/health';
import {fetchServices,previewQuote} from './api/quotes';
import './quote.css';

const currency=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const money=(value:number)=>currency.format(value);
const message=(error:unknown,fallback:string)=>error instanceof Error?error.message:fallback;
type Field='service'|'quantity'|'discount';
type Errors=Partial<Record<Field,string>>;
function validate(service:string,quantity:string,discount:string,services:Service[]):Errors{
  const errors:Errors={};
  if(!isServiceType(service)||!services.some(item=>item.type===service))errors.service='Selecciona un servicio disponible.';
  if(!quantity.trim())errors.quantity='Ingresa una cantidad.';
  else if(!Number.isInteger(Number(quantity))||Number(quantity)<1||Number(quantity)>100)errors.quantity='Ingresa un número entero entre 1 y 100.';
  if(!discount.trim())errors.discount='Ingresa un descuento (0 si no aplica).';
  else if(!Number.isInteger(Number(discount))||Number(discount)<0||Number(discount)>20)errors.discount='Ingresa un porcentaje entero entre 0 y 20.';
  return errors;
}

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
  const [attempted,setAttempted]=useState(false);
  const [needsRecalculation,setNeedsRecalculation]=useState(false);
  const request=useRef<AbortController|null>(null);
  const form=useRef<HTMLFormElement|null>(null);
  const errors=attempted?validate(service,quantity,discount,services):{};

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

  function edit(field:Field,value:string){
    // Invalidate immediately, before React renders or any old response settles.
    const previous=request.current;
    request.current=null;
    previous?.abort();
    if(quote||calculating)setNeedsRecalculation(true);
    setQuote(null);setQuoteError('');setCalculating(false);
    if(field==='service')setService(value);
    else if(field==='quantity')setQuantity(value);
    else setDiscount(value);
  }

  async function calculate(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(request.current||catalogLoading||catalogError)return;
    setAttempted(true);setQuote(null);setQuoteError('');
    const problems=validate(service,quantity,discount,services);
    const first=(['service','quantity','discount'] as const).find(field=>problems[field]);
    if(first){
      form.current?.querySelector<HTMLElement>('#'+first)?.focus();
      return;
    }
    const input={service,quantity:Number(quantity),discountPercent:Number(discount)};
    if(!isQuoteRequest(input)){setQuoteError('Revisa los datos de la cotización.');return;}
    const payload:QuoteRequest=input;
    const controller=new AbortController();
    request.current=controller;
    setCalculating(true);setNeedsRecalculation(false);
    try{
      const result=await previewQuote(payload,controller.signal);
      if(request.current===controller&&!controller.signal.aborted)setQuote(result);
    }catch(error){
      if(request.current===controller&&!controller.signal.aborted)setQuoteError(message(error,'No se pudo calcular la cotización.'));
    }finally{
      if(request.current===controller){
        request.current=null;
        if(!controller.signal.aborted)setCalculating(false);
      }
    }
  }

  const selected=services.find(item=>item.type===service);
  const invalid=Object.keys(errors).length>0;
  const empty=!service||!quantity.trim()||!discount.trim();
  const summaryStatus=calculating?'Calculando tu cotización…':quote?'Cotización calculada correctamente. Total '+money(quote.total)+' CLP.':quoteError?'No se pudo calcular. Corrige los datos o vuelve a intentarlo.':invalid?'Revisa los campos indicados antes de calcular.':needsRecalculation?'Los datos cambiaron. Calcula nuevamente para obtener un resultado actualizado.':empty?'Completa los campos para continuar.':'Completa los datos y presiona Calcular para consultar el desglose.';

  return <main className="quote-shell">
    <header className="quote-header">
      <div><span className="quote-eyebrow">Agent Lab · Cotizador Express</span>
        <h1>Calcula tu cotización</h1>
        <p>Selecciona un servicio y consulta el precio final en pesos chilenos.</p></div>
      <section className="health-indicator" aria-label="Estado de conexión"><span aria-hidden="true" className={status==='API conectada'?'health-dot connected':'health-dot'}/><span role="status">{status}</span></section>
    </header>
    <section aria-labelledby="catalog-title" className="catalog-section" aria-busy={catalogLoading}>
      <h2 id="catalog-title">Servicios disponibles</h2>
      {catalogLoading?<p role="status">Cargando servicios…</p>:catalogError?
        <div className="quote-error"><p role="alert">{catalogError}</p><button type="button" className="retry-button" onClick={()=>setCatalogAttempt(n=>n+1)}>Reintentar</button></div>:
        <div className="service-grid">{services.map(item=><article key={item.type} className={'service-card'+(item.type===service?' selected':'')}>
          <h3>{item.label}</h3><strong>{money(item.unitPrice)}</strong><span>por unidad{item.type===service?' · Seleccionado':''}</span>
        </article>)}</div>}
    </section>
    <div className="quote-grid">
      <section className="quote-panel" aria-labelledby="form-title">
        <h2 id="form-title">Configura tu servicio</h2>
        <form ref={form} onSubmit={calculate} noValidate>
          <fieldset disabled={catalogLoading||!!catalogError}>
            <label htmlFor="service">Servicio</label>
            <select id="service" value={service} required aria-invalid={!!errors.service} aria-describedby={errors.service?'service-error':undefined} onChange={e=>edit('service',e.target.value)}>
              <option value="" disabled>Selecciona un servicio</option>
              {services.map(item=><option key={item.type} value={item.type}>{item.label} — {money(item.unitPrice)}</option>)}
            </select>
            {errors.service&&<p id="service-error" className="field-error">{errors.service}</p>}
            <div className="quote-fields">
              <div>
                <label htmlFor="quantity">Cantidad</label>
                <input id="quantity" type="number" min={1} max={100} step={1} required value={quantity} aria-invalid={!!errors.quantity} aria-describedby={'quantity-hint'+(errors.quantity?' quantity-error':'')} onChange={e=>edit('quantity',e.target.value)}/>
                <small id="quantity-hint" className="field-hint">De 1 a 100 unidades.</small>
                {errors.quantity&&<p id="quantity-error" className="field-error">{errors.quantity}</p>}
              </div>
              <div>
                <label htmlFor="discount">Descuento (%)</label>
                <input id="discount" type="number" min={0} max={20} step={1} required value={discount} aria-invalid={!!errors.discount} aria-describedby={'discount-hint'+(errors.discount?' discount-error':'')} onChange={e=>edit('discount',e.target.value)}/>
                <small id="discount-hint" className="field-hint">De 0 a 20%.</small>
                {errors.discount&&<p id="discount-error" className="field-error">{errors.discount}</p>}
              </div>
            </div>
            {selected&&<p className="unit-price">Tarifa unitaria: <strong>{money(selected.unitPrice)}</strong></p>}
            <button className="calculate-button" type="submit" disabled={calculating}>{calculating?'Calculando…':'Calcular'}</button>
          </fieldset>
        </form>
        {quoteError&&<p className="quote-error" role="alert">{quoteError}</p>}
      </section>
      <section className="quote-panel quote-summary" aria-labelledby="summary-title">
        <h2 id="summary-title">Resumen de cotización</h2>
        <p className={quote?'quote-success':'quote-empty'} role="status" aria-live="polite" aria-atomic="true">{summaryStatus}</p>
        {quote&&<dl className="quote-breakdown">
          <div><dt>Subtotal</dt><dd>{money(quote.subtotal)}</dd></div>
          <div><dt>Descuento</dt><dd>{money(quote.discount)}</dd></div>
          <div className="quote-total"><dt>Total CLP</dt><dd>{money(quote.total)}</dd></div>
        </dl>}
      </section>
    </div>
    <footer className="quote-footer">Cotizador Express · Valores calculados por la API en CLP</footer>
  </main>;
}
