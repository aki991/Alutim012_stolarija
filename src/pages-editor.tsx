import { JobAssignmentInfo } from './components/JobAssignmentInfo';
import { JobSiteCosts } from './components/JobSiteCosts';
import { DimensionDialog } from './components/DimensionDialog';
import { hasDrawingDimensions, type PositionDimension } from './position-dimensions';
import { NumberInput } from './components/NumberInput';
import { fmt } from './custom/geometry';
import { Fragment, useEffect, useRef, useState } from 'react';
import { ElementCutList } from './custom/ElementCutList';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronRight, Copy, Expand, Minus, MoreVertical, Pencil, PencilLine, Plus, RotateCcw, Settings2, Trash2, UserRound, X } from 'lucide-react';
import { canEditJob, canEditPrices, hasPositionPriceCorrection, assignedMeasurement, awaitingMeasurements, useStore, workspaceDraft, withPositionPrice } from './store';
import { useOfflineWork } from './team-session';
import type { Opening, Position } from './models';
import { uid } from './catalog';
import { calculate, euro, manualBaseForUnit, positionCostInJob, validatePosition, positionPriceLabel, jobReviewLabel } from './services/calculation';
import { formatMeasurementDate, scheduledMeasurementDate, useBelgradeToday } from './services/measurement-schedule';
import { fieldTypes, makeFieldPosition, selectableFieldTypes, typeOfPosition } from './field-types';
import { Empty, Modal, Saved } from './components/UI';
import { centralWidth } from './fixed-panels';
import { CombinationControls } from './components/CombinationControls';
import { MainLeafControl } from './components/MainLeafControl';
import { EqualFieldsControl } from './components/EqualFieldsControl';
import { AddFieldControl } from './components/AddFieldControl';
import { ViewOpeningControl } from './components/ViewOpeningControl';
import { ElementNameField, RenameElementDialog } from './components/ElementName';
import { elementView, viewLabels } from './view-orientation';
import { doubleDoorLeaves } from './combination';
import { FixedPanelPicker } from './components/FixedPanelPicker';
import { Drawing } from './components/Drawing';
import { DimensionControls } from './components/DimensionControls';
import { ElementGlyph } from './components/ElementGlyph';
import { FieldHeader } from './components/FieldHeader';
import { PositionOptions } from './components/PositionOptions';
import { DoorBottomControls } from './components/DoorBottomControls';
import { doorBottomLabel } from './door-bottom';
import { PositionEquipment } from './components/PositionEquipment';
import { ShutterControls } from './components/ShutterControls';
import { openingBoxHeight, shutterOf } from './shutters';
import { JobProgress } from './components/JobProgress';
import { canFinishMeasurement, hasCompletionDeadline } from './services/job-progress';
import { JobStatus } from './components/JobStatus';
import { JobForm } from './components/JobForm';
import { ModelLayoutControls } from './components/ModelLayoutControls';
import { maxModelDimension } from './model-layout';
import { findCatalogModel } from './catalog-models';
import { portaCatalogPath, portaRoyalTypes } from './porta-royal';
import { TeamJobPanel } from './pages-team';
import { OfflineJobTransferButton } from './components/OfflineJobTransfer';

export function TypeChooser(){
 const {id}=useParams(),job=useStore(s=>s.jobs.find(j=>j.id===id));
 if(!job)return <MissingJob/>;
 return <div className="field-page"><FieldHeader title={`Novi posao: ${job.customer.name}`} back={`/posao/${job.id}`}/><main className="type-chooser"><div className="type-grid">
 {selectableFieldTypes.map(type=><Link key={type.id} className="type-tile" to={`/posao/${job.id}/nov/${type.id}`}><ElementGlyph type={type.id} wings={['prozor','klizni'].includes(type.id)?2:1}/><span>{type.label}</span></Link>)}
 <Link className="type-tile" to={portaCatalogPath(job.id)}><ElementGlyph type="sobna-vrata"/><span>Sobna vrata</span></Link>
 </div><Link className="field-button field-button-light type-catalog-link" to={`/posao/${job.id}/modeli`}>Pretraži sve modele <ChevronRight size={18}/></Link></main></div>;
}
export function MissingJob(){return <Empty title="Posao nije pronađen" action={<Link className="field-button field-button-yellow" to="/poslovi">Svi poslovi</Link>}/>;}

export function Editor(){
 const {id}=useParams(),state=useStore(),{jobs,settings,updateJob,saveState,teamMember}=state,job=jobs.find(j=>j.id===id);
 const {state:locationState}=useLocation();
 const {offline}=useOfflineWork();
 const today=useBelgradeToday();
 const [dataOpen,setDataOpen]=useState(false),[deleting,setDeleting]=useState<Position|null>(null),[renaming,setRenaming]=useState<Position|null>(null);
 if(!job)return <MissingJob/>;
 const editable=canEditJob(state,job),waiting=awaitingMeasurements(state,job);
 const assigned=assignedMeasurement(state,job);
 const measurementDate=scheduledMeasurementDate(job,assigned,today);
 const statusLocked=!editable||assigned;
 const total=calculate(job,settings);
 const editPrices=canEditPrices(state);
 function duplicate(p:Position){
  const copy=structuredClone(p);
  updateJob(job!.id,{positions:[...job!.positions,{...copy,id:uid(),name:p.name+' (kopija)'}]});
 }
 function move(index:number,by:number){const positions=[...job!.positions];[positions[index],positions[index+by]]=[positions[index+by],positions[index]];updateJob(job!.id,{positions});}
 return <div className="field-page summary-page"><FieldHeader title={`Posao: ${job.customer.name}`} back="/poslovi"/>
 <main className="job-summary">
  <div className="summary-customer"><button aria-label="Podaci o kupcu" className="summary-customer-info" onClick={()=>setDataOpen(true)}><UserRound/><span><strong>{job.customer.name}</strong><small>{job.customer.address||(editable?'Dodaj podatke o kupcu':'Adresa nije navedena')}</small></span>{editable&&<Pencil size={18}/>}</button><JobStatus value={job.status} name={job.customer.name} locked={statusLocked} measurementReady={canFinishMeasurement(job)} offerReady={hasCompletionDeadline(job)} onChange={status=>{updateJob(job.id,{status});useStore.getState().retrySave();}}/></div>
  <div className="summary-toolbar">
   {offline&&job.positions.length>0&&<OfflineJobTransferButton key={job.id} job={job}/>}
   <Saved state={saveState} shared={Boolean(teamMember)}/>
  </div>
  {teamMember&&locationState?.offlineJobTransferred===true&&<p className="field-message" role="status">Posao je prebačen u tim.</p>}
  {assigned&&measurementDate&&<p className="field-message">Merenje treba uraditi <time dateTime={measurementDate}>{formatMeasurementDate(measurementDate)}</time></p>}
  <JobAssignmentInfo job={job}/>
  {job.salonRequest&&<section className="team-card"><h2>Zahtev salona: {job.salonRequest.salonName}</h2><p>Poslato šefu: {job.salonRequest.managerName}</p><p>{job.salonRequest.instructions}</p>{job.positions.some(p=>p.measurementPending)&&<p>Otvorite izabrana vrata i sačuvajte izmerene dimenzije za svaki model.</p>}</section>}
  <JobProgress job={job}/>
  {(editable||teamMember?.role==='manager')&&<JobSiteCosts job={job} readOnly={!editable} onChange={patch=>updateJob(job.id,patch)}/>}
  {waiting?<section className="team-card team-measurement-wait"><h2>Merenje je u toku</h2><p>Elementi, mere i ponuda biće dostupni kad zadužena osoba potvrdi završetak merenja.</p></section>:
  !job.positions.length?<Empty title={editable?"Dodajte prvi element":"Nema sačuvanih elemenata"} action={editable&&<Link className="field-button field-button-red" to={`/posao/${job.id}/dodaj`}><Plus/>Dodaj element</Link>}/>:
  <div className={settings.showPrices===false?"summary-grid without-prices":"summary-grid"}><section className="job-lines" aria-label="Elementi posla"><div className="job-line-head"><span>#</span><span>Element</span><span>Dimenzije (mm)</span><span>Kom.</span>{settings.showPrices!==false&&<span>Cena</span>}<span/></div>
   {job.positions.map((p,i)=>{
    const element=<><span className="line-sketch"><Drawing position={p} compact/></span><strong>{p.name}</strong></>;
    return <Fragment key={p.id}><article className="job-line">
    <span className="line-number">{i+1}.</span>
    {editable?<Link className="line-element" to={`/posao/${job.id}/element/${p.id}`}>{element}</Link>:<div className="line-element">{element}</div>}
    <span className="line-dimensions">{p.measurementPending?'Čeka merenje':`${fmt(p.width)} × ${fmt(p.height+openingBoxHeight(p))}`}<span className="line-quantity-inline">{p.quantity} kom.</span><small>{p.portaRoyal?`Tip ${portaRoyalTypes[p.portaRoyal.type]}`:p.modelLayout?`${p.modelLayout.rows.reduce((n,row)=>n+row.cells.filter(cell=>cell.infill!=='space').length,0)} polja`:`${p.segments.length} ${p.segments.length===1?'krilo':'krila'}`}</small>{doorBottomLabel(p)&&<small>{doorBottomLabel(p)}</small>}</span>
    <span className="line-quantity">{p.quantity}<small> kom.</small></span>
    {settings.showPrices!==false&&<strong className="line-price">{positionPriceLabel(total.positions[i],p)}</strong>}
    {editable&&<div className="line-tools"><Link to={`/posao/${job.id}/element/${p.id}`} className="field-icon-button" aria-label={`Izmeni element ${i+1}`}><Pencil/></Link><details className="line-menu"><summary className="field-icon-button" aria-label={`Meni elementa ${i+1}`}><MoreVertical/></summary><div>
      <button onClick={e=>{setRenaming(p);e.currentTarget.closest('details')?.removeAttribute('open');}}><PencilLine/>Promeni naziv</button>
      <button onClick={e=>{duplicate(p);e.currentTarget.closest('details')?.removeAttribute('open');}}><Copy/>Dupliraj</button>
      <button disabled={i===0} onClick={e=>{move(i,-1);e.currentTarget.closest('details')?.removeAttribute('open');}}><ArrowUp/>Pomeri gore</button>
      <button disabled={i===job.positions.length-1} onClick={e=>{move(i,1);e.currentTarget.closest('details')?.removeAttribute('open');}}><ArrowDown/>Pomeri dole</button>
      {(editPrices||!hasPositionPriceCorrection(p))&&<button onClick={e=>{setDeleting(p);e.currentTarget.closest('details')?.removeAttribute('open');}}><Trash2/>Obriši</button>}
    </div></details></div>}
   </article><ElementCutList position={p} job={job}/></Fragment>;})}
  </section>{settings.showPrices!==false&&<aside className="summary-price"><div><span>{(total.manual||total.vatMode==='inclusive')?'Osnovica bez PDV-a':'Elementi i odabrani radovi'}</span><strong>{euro(total.manual||total.vatMode==='inclusive'?total.net:total.subtotal)}</strong></div>{total.discount>0&&<div><span>Popust {job.discountMode==='amount'?'':`${job.discount}%`}</span><strong>−{euro(total.discount)}</strong></div>}<>{total.surcharge>0&&<div><span>Uvećanje</span><strong>{euro(total.surcharge)}</strong></div>}{total.manual&&<p>Ručna ukupna cena</p>}</>{total.vatMode!=='none'&&<div><span>{`PDV ${total.vat}%${total.vatMode==='inclusive'?' (uključen)':''}`}</span><strong>{euro(total.tax)}</strong></div>}<section><h2>{total.hasUnpriced?'Zbir poznatih stavki':'Okvirna cena'}</h2><strong data-testid="job-total">{euro(total.total)}</strong></section><p>{total.hasUnpriced?jobReviewLabel(job,total)+'. Zbir obuhvata stavke sa izračunatom cenom.':'Demonstracione cene. Konačnu ponudu potvrđuje kancelarija.'}</p></aside>}</div>}
  <TeamJobPanel job={job}/>
 </main>
 {!waiting&&<footer className="field-bottom-actions job-quick-actions">{editable&&<Link className="field-button field-button-red" to={`/posao/${job.id}/dodaj`}><Plus/>Dodaj element</Link>}{settings.showPrices!==false&&editPrices&&<Link className="field-button field-button-light" to={`/posao/${job.id}/korekcija`}><Settings2/>Korekcija cene</Link>}<Link className="field-button field-button-yellow summary-more-offer" to={`/posao/${job.id}/ponuda`}>{!editable?"Pogledaj ponudu":settings.showPrices===false?"Pregledaj i podeli dokument":"Pogledaj cenu i podeli dokument"} <ArrowRight size={18}/></Link></footer>}
 {dataOpen&&<JobForm job={job} measurementDate={measurementDate} readOnly={!editable} statusLocked={statusLocked} onClose={()=>setDataOpen(false)} onSave={(j,baseline)=>{updateJob(job.id,j,baseline);setDataOpen(false);}}/>}
 {renaming&&<RenameElementDialog position={renaming} onClose={()=>setRenaming(null)} onSave={name=>{const current=useStore.getState().jobs.find(j=>j.id===job.id);if(current)updateJob(job.id,{positions:current.positions.map(position=>position.id===renaming.id?{...position,name}:position)});setRenaming(null);}}/>}
 {deleting&&<Modal title="Obriši element?" onClose={()=>setDeleting(null)}><p>{deleting.name}</p><div className="modal-footer"><button className="field-button field-button-light" onClick={()=>setDeleting(null)}>Otkaži</button><button className="field-button field-button-red" onClick={()=>{updateJob(job.id,{positions:job.positions.filter(p=>p.id!==deleting.id)});setDeleting(null);}}>Obriši element</button></div></Modal>}
 </div>;
}

const wingNames=['Jedno','Dva','Tri','Četiri','Pet','Šest'];
export function ElementEditor(){
 const {id,type,positionId}=useParams(),[params]=useSearchParams(),navigate=useNavigate(),location=useLocation();
 const {jobs,settings,updateJob}=useStore(),job=jobs.find(j=>j.id===id),original=job?.positions.find(p=>p.id===positionId);
 const editPrices=useStore(canEditPrices);
 const template=params.has('template')?Number(params.get('template')):undefined;
 const model=findCatalogModel(params.get('model'));
 const {offline}=useOfflineWork();
 const draft=workspaceDraft(`alu-position-draft-v1:${id}:${positionId||(template===6?'kombinacija':type)}:${model?.id??(template===6?'':template??'')}`,offline);
 const [p,setPosition]=useState<Position>(()=>{
  const initial=original?structuredClone(original):{...makeFieldPosition(type||'prozor',template,model?.id),...settings.elementDefaults};
  return (job && draft.read()) || initial;
 });
 const [chosen,setChosen]=useState<number|null>(null),[options,setOptions]=useState(false),[expanded,setExpanded]=useState(false),[zoom,setZoom]=useState(1),[message,setMessage]=useState(''),[draftError,setDraftError]=useState(false);
 const [layout,setLayout]=useState(false);
 const [editingDimension,setEditingDimension]=useState<PositionDimension|null>(null);
 const positionRef=useRef(p);
 if(!job||positionId&&!original)return <MissingJob/>;
 const combination=p.combination,modelLayout=p.modelLayout;
 const boxInHeight=openingBoxHeight(p);
 const measured={width:p.width,height:p.height+boxInHeight};
 const dimensionLimit=(key:'width'|'height')=>(modelLayout?maxModelDimension:key==='width'?6000:3500)+(key==='height'?boxInHeight:0);
 const heightLabel=boxInHeight?'Visina otvora (mm)':'Visina (mm)';
 const standaloneShutter=p.category==='Roletne'?shutterOf(p):undefined;
 const mode=combination?'kombinacija':type||typeOfPosition(p),special=['roletna','komarnik','ostalo'].includes(mode),isFixed=mode==='fiksni',isSliding=mode==='klizni',isDoor=['vrata','balkonska'].includes(mode);
 const errors=validatePosition(p),price=positionCostInJob(job,editPrices?p:withPositionPrice(p,original),settings);
 const persist=(next:Position)=>{positionRef.current=next;try{draft.write(next);setDraftError(false);}catch{setDraftError(true);}setPosition(next);};
 const patch=(value:Partial<Position>)=>persist({...positionRef.current,...value});
 const dimension=(key:'width'|'height',value:number)=>{
  const previous=positionRef.current;
  if(key==='height'){patch({height:value-openingBoxHeight(previous)});return;}
  if(previous.modelLayout){patch({width:value,segments:[{width:value,opening:'Fiksno'}]});return;}
  const oldWidth=centralWidth(previous.width,previous.fixedPanels),newWidth=Math.max(0,centralWidth(value,previous.fixedPanels));
  persist({...previous,width:value,segments:previous.segments.map(s=>({...s,width:oldWidth>0?Math.round(s.width/oldWidth*newWidth*100)/100:newWidth/previous.segments.length}))});
 };
 const count=(n:number)=>{patch({...(n===2?{}:{mainLeaf:undefined}),segments:Array.from({length:n},(_,i)=>({width:centralWidth(p.width,p.fixedPanels)/n,opening:isFixed||special?'Fiksno':isSliding?'Klizno':p.segments[i]?.opening||(i===0?'Levo + kip':'Desno')}))});setChosen(null);setMessage('');};
 const opening=(value:string)=>{
  if(value==='pair'){
   if(p.segments.length<2){setMessage('Za levo + desno izaberite najmanje dva krila.');return;}
   patch({segments:p.segments.map((s,i)=>({...s,opening:i===0?'Levo':i===p.segments.length-1?'Desno':'Fiksno'}))});setChosen(null);
  }else patch({segments:p.segments.map((s,i)=>chosen===null||chosen===i?{...s,opening:value as Opening}:s)});
  setMessage('');
 };
 const activeOpening=chosen!==null?p.segments[chosen]?.opening:p.segments.length>=2&&p.segments[0].opening==='Levo'&&p.segments.at(-1)?.opening==='Desno'?'pair':p.segments.every(s=>s.opening===p.segments[0].opening)?p.segments[0].opening:'';
 const openingChoices=isSliding?[['Klizno','Klizno'],['Fiksno','Fiksno']]:isFixed||special?[['Fiksno','Fiksno']]:[['Levo + kip','Levo + kip'],['Desno + kip','Desno + kip'],['Levo','Levo'],['Desno','Desno'],['Kip','Kip / otklop'],['Fiksno','Fiksno'],['pair','Levo + desno']];
 const save=()=>{
  if(errors.length){setMessage(errors[0]);return;}
  const current=useStore.getState().jobs.find(j=>j.id===job.id);if(!current)return;
  const positions=current.positions.some(pos=>pos.id===p.id)
   ?current.positions.map(pos=>pos.id===p.id?p:pos)
   :[...current.positions,p];
  if(!draft.commit(()=>updateJob(job.id,{positions}))){
   setMessage('Element nije sačuvan. Proverite prostor na uređaju i pokušajte ponovo.');
   return;
  }
  navigate(`/posao/${job.id}`);
 };
 const drawing=<><div className="field-canvas-toolbar"><span>{modelLayout?.cornerAfter?'Razvijeni pogled':chosen===null?viewLabels[elementView(p)]:`Izabrano krilo ${chosen+1}`}</span><div><button className="field-icon-button" aria-label="Resetuj prikaz" onClick={()=>setZoom(1)}><RotateCcw/></button><button className="field-icon-button" aria-label="Proširi prikaz" onClick={()=>setExpanded(true)}><Expand/></button></div></div><div className="field-drawing"><Drawing position={p} selected={chosen??-1} onSelect={combination||modelLayout?undefined:setChosen} onDimensionSelect={setEditingDimension} zoom={zoom}/></div></>;
 return <div className="field-page measuring-page"><FieldHeader title={`${original?'Izmeni element':modelLayout?p.name:fieldTypes.find(t=>t.id===mode)?.label||'Element'} — ${job.customer.name}`} back={original?`/posao/${job.id}`:location.state?.catalogReturn??`/posao/${job.id}/${model?'modeli':'dodaj'}`}/>
 <main className="measurement-workspace"><section className="measurement-canvas">{drawing}<p className="field-sketch-note">{hasDrawingDimensions(p)?'Kliknite kotu za izmenu mere · Terenska skica':'Terenska skica · potrebna tehnička provera'}</p></section>
 <section className="measurement-controls" aria-label="Podešavanja elementa"><ElementNameField position={p} onChange={patch}/>{combination?<CombinationControls position={p} combination={combination} onChange={patch}/>:<>
 <DimensionControls size={measured} min={{width:200,height:200+boxInHeight}} max={{width:dimensionLimit('width'),height:dimensionLimit('height')}} heightLabel={heightLabel} onChange={dimension}/>
 {standaloneShutter&&<ShutterControls position={p} config={standaloneShutter} onChange={shutterConfig=>patch({shutterConfig})}/>}
 {modelLayout?<ModelLayoutControls dimensionsOnDrawing={hasDrawingDimensions(p)} layout={modelLayout} width={p.width} height={p.height} onChange={modelLayout=>patch({modelLayout})}/>:<>
 {(mode==='prozor'||isDoor)&&<button className="field-options-button fixed-panel-trigger" onClick={()=>setLayout(true)}><Settings2/>Raspored fiksnih polja<ChevronRight/></button>}
 {!special&&<section className="visual-control"><h2>Broj krila</h2><div className="wing-count-options" role="group" aria-label="Broj krila">{(isDoor?[1,2]:Array.from({length:Math.max(3,p.segments.length)},(_,i)=>i+1)).map(n=><button key={n} className={p.segments.length===n?'selected':''} aria-pressed={p.segments.length===n} aria-label={`${wingNames[n-1]} ${n===1?'krilo':'krila'}`} onClick={()=>count(n)}><ElementGlyph type="prozor" wings={n}/><span>{wingNames[n-1]}</span></button>)}</div></section>}
 {!special&&<section className="visual-control"><div className="opening-heading"><h2>Otvaranje</h2>{chosen!==null&&<button className="field-text-button" onClick={()=>setChosen(null)}>Sva krila</button>}</div><div className="opening-options" role="group" aria-label="Otvaranje">{openingChoices.map(([value,label])=><button key={value} className={activeOpening===value?'selected':''} aria-pressed={activeOpening===value} onClick={()=>opening(value)}><ElementGlyph type={value==='Fiksno'?'fiksni':isSliding?'klizni':'prozor'} wings={value==='pair'?2:1} opening={value==='pair'?undefined:value}/><span>{label}</span></button>)}</div></section>}
 {isDoor&&doubleDoorLeaves(p)&&<MainLeafControl position={p} onChange={patch} select={false}/>}</>}</>}
 <ViewOpeningControl position={p} onChange={value=>{patch(value);setChosen(null);}}/>
 <AddFieldControl position={p} onApply={next=>{persist(next);setChosen(null);setMessage('');}}/>
 <EqualFieldsControl position={p} onChange={next=>{patch(next);setMessage('');}}/>
 <section className="visual-control material-control"><h2>Materijal</h2><div role="group" aria-label="Materijal">{(['PVC','ALU'] as const).map(material=><button key={material} aria-pressed={p.material===material} className={p.material===material?'selected':''} onClick={()=>patch({material,profile:material==='PVC'?'PVC 70 mm':'ALU termo profil'})}>{material}</button>)}</div></section>
 <DoorBottomControls position={p} onChange={patch}/>
 <PositionEquipment position={p} onChange={patch}/>
 <button className="field-options-button" onClick={()=>setOptions(true)}><Settings2/>Dodatne opcije<ChevronRight/></button>
 {(errors.length>0||message)&&<div className="field-error" role="alert">{message||errors[0]}</div>}
 {draftError&&<p className="field-error" role="alert">Nacrt se ne može sačuvati. Dodajte element pre napuštanja ekrana.</p>}
 </section></main>
 <footer className="measurement-footer">{settings.showPrices!==false&&<div className="measurement-amount"><span>Okvirno · {p.quantity} {p.quantity===1?'komad':'komada'}</span><strong>{errors.length?'—':positionPriceLabel(price,p)}</strong></div>}<button className="field-button field-button-yellow" onClick={save} disabled={errors.length>0}><Check/>{original?'Sačuvaj izmene':'Dodaj u posao'}</button></footer>
 {layout&&<FixedPanelPicker position={p} isDoor={isDoor} onClose={()=>setLayout(false)} onApply={next=>{persist(next);setChosen(null);setMessage('');setLayout(false);}}/>}
 {options&&<PositionOptions position={p} allocationUnit={price.allocationUnit} toBase={finalUnit=>manualBaseForUnit(job,p,settings,finalUnit)} automaticUnit={price.calculated} onChange={patch} onClose={()=>setOptions(false)}/>}
 {expanded&&<Modal title="Prošireni crtež" wide onClose={()=>setExpanded(false)}><div className="expanded-zoom" role="group" aria-label="Uvećanje crteža"><button className="field-icon-button" aria-label="Umanji crtež" disabled={zoom<=.7} onClick={()=>setZoom(Math.max(.7,zoom-.1))}><Minus/></button><button className="field-text-button" onClick={()=>setZoom(1)}>Resetuj prikaz</button><button className="field-icon-button" aria-label="Uvećaj crtež" disabled={zoom>=1.4} onClick={()=>setZoom(Math.min(1.4,zoom+.1))}><Plus/></button></div><div className="field-expanded-drawing"><Drawing position={p} selected={chosen??-1} onSelect={combination?undefined:setChosen} onDimensionSelect={setEditingDimension} zoom={zoom}/></div>{!combination&&!['Vrata','Ulazna vrata','Sobna vrata','Klizni sistemi'].includes(p.category)&&<div className="expanded-measures">{([['width','Širina (mm)'],['height',heightLabel]] as const).map(([key,label])=><label key={key}>{label}<NumberInput aria-label={label} inputMode="numeric" value={measured[key]} onChange={e=>dimension(key,+e.target.value)}/></label>)}</div>}</Modal>}
 {editingDimension&&<DimensionDialog position={p} dimension={editingDimension} onClose={()=>setEditingDimension(null)} onApply={next=>{persist(next);setEditingDimension(null);}}/>}
 </div>;
}
