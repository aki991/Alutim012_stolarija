import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Opening, Position } from '../models';
import { infills, movements, type Infill, type Movement } from '../model-layout';
import { addField, addFieldKind, defaultFieldWidth, openingChoices, type FieldSide } from '../add-field';
import { validatePosition } from '../services/calculation';
import { Drawing } from './Drawing';
import { NumberInput } from './NumberInput';
import { Field, Modal } from './UI';

const sideLabel:Record<FieldSide,string>={left:'levo',right:'desno'};

/** Grow an element sideways: a window becomes a two- or three-field window, a door gets a side field or a window. */
export function AddFieldControl({position,onApply}:{position:Position;onApply:(next:Position)=>void}){
 const heading=useId();
 const [side,setSide]=useState<FieldSide|null>(null);
 const kind=addFieldKind(position);
 if(!kind)return null;
 return <section className="visual-control choice-control add-field-control" aria-labelledby={heading}>
  <h2 id={heading}>Dodaj polje</h2>
  <div role="group" aria-label="Dodaj polje" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
   {(['left','right'] as FieldSide[]).map(value=><button type="button" key={value} onClick={()=>setSide(value)}><Plus aria-hidden="true" size={18}/> Dodaj {sideLabel[value]}</button>)}
  </div>
  <p>{kind==='door'?'Uz vrata dodajte fiksno polje ili prozor sa otvaranjem.':kind==='model'?'Novo polje se dodaje u svaki red modela.':'Dodajte krilo ili fiksno polje pored postojećih.'}</p>
  {side&&<AddFieldDialog position={position} side={side} onClose={()=>setSide(null)} onApply={next=>{setSide(null);onApply(next);}}/>}
 </section>;
}

function AddFieldDialog({position,side,onApply,onClose}:{position:Position;side:FieldSide;onApply:(next:Position)=>void;onClose:()=>void}){
 const kind=addFieldKind(position)!;
 const [width,setWidth]=useState(defaultFieldWidth(position));
 const [opening,setOpening]=useState<Opening>('Fiksno');
 const [movement,setMovement]=useState<Movement>('fixed');
 const [infill,setInfill]=useState<Infill>('glass');
 // A measured window opening usually stays the same; a door usually grows by its side field.
 const [keepTotal,setKeepTotal]=useState(kind!=='door');
 let next=position,error='';
 try{next=addField(position,{side,width,opening,movement,infill,keepTotal});error=validatePosition(next)[0]??'';}catch(e){error=(e as Error).message;}
 const doorWindow=kind==='door'&&opening!=='Fiksno';
 return <Modal title={`Dodaj polje ${sideLabel[side]}`} onClose={onClose}>
  <form className="dimension-dialog add-field-dialog" onSubmit={e=>{e.preventDefault();if(!error)onApply(next);}}>
   {kind==='model'?<>
    <Field label="Otvaranje novog polja"><select value={movement} onChange={e=>setMovement(e.target.value as Movement)}>{Object.entries(movements).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
    <Field label="Ispuna novog polja"><select value={infill} onChange={e=>setInfill(e.target.value as Infill)}>{Object.entries(infills).filter(([value])=>value!=='space').map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
   </>:<Field label="Otvaranje novog polja"><select value={opening} onChange={e=>setOpening(e.target.value as Opening)}>{openingChoices(position).map(value=><option key={value}>{value}</option>)}</select></Field>}
   <Field label="Širina novog polja (mm)"><NumberInput inputMode="numeric" min={100} value={width} onChange={e=>setWidth(Number(e.target.value))}/></Field>
   <Field label="Ukupna širina"><select value={keepTotal?'keep':'grow'} onChange={e=>setKeepTotal(e.target.value==='keep')}><option value="keep">Ostaje {position.width} mm, polje se uzima od {kind==='door'?'krila vrata':'susednog polja'}</option><option value="grow">Povećava se za širinu novog polja</option></select></Field>
   <p>{doorWindow?'Vrata dobijaju prozor pored sebe i prelaze u kombinaciju vrata i prozora. Visinu prozora možete promeniti posle.':kind==='door'?'Fiksno polje se dodaje pored vrata; prag ostaje samo ispod krila.':'Pregled se menja dok birate. Promena se čuva kada potvrdite.'}{!error&&` Nova ukupna širina: ${next.width} mm.`}</p>
   <div className="dimension-dialog-preview" aria-label="Pregled sa novim poljem"><Drawing position={error?position:next}/></div>
   {error&&<p className="field-error" role="alert">{error}</p>}
   <div className="modal-footer"><button type="button" className="field-button field-button-light" onClick={onClose}>Otkaži</button><button type="submit" className="field-button field-button-yellow" disabled={!!error}>Dodaj polje</button></div>
  </form>
 </Modal>;
}
