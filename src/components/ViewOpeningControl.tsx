import { useId } from 'react';
import type { Position } from '../models';
import { elementView, hasSwingLeaves, openingDirectionLabels, openingDirectionOf, supportsView, viewLabels, withView, type ElementView, type OpeningDirection } from '../view-orientation';

const viewChoices:Record<ElementView,string>={outside:'Spolja',inside:'Iznutra'};

/** How the sketch is seen and which way the leaves open; both go to the office specification. */
export function ViewOpeningControl({position,onChange}:{position:Position;onChange:(patch:Partial<Position>)=>void}){
 const heading=useId();
 if(!supportsView(position))return null;
 const view=elementView(position),direction=openingDirectionOf(position),swing=hasSwingLeaves(position);
 return <section className="visual-control choice-control view-opening-control" aria-labelledby={heading}>
  <h2 id={heading}>{swing?'Pogled i otvaranje':'Pogled na crtež'}</h2>
  {swing&&<h3>Pogled</h3>}
  <div role="group" aria-label="Pogled na crtež" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
   {(Object.keys(viewChoices) as ElementView[]).map(value=><button type="button" key={value} aria-pressed={view===value} className={view===value?'selected':''} onClick={()=>onChange(withView(position,value))}>{viewChoices[value]}</button>)}
  </div>
  {swing&&<><h3>Otvaranje krila</h3><div role="group" aria-label="Smer otvaranja" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
   {(Object.keys(openingDirectionLabels) as OpeningDirection[]).map(value=><button type="button" key={value} aria-pressed={direction===value} className={direction===value?'selected':''} onClick={()=>onChange({openingDirection:value})}>{openingDirectionLabels[value]}</button>)}
  </div></>}
  <p>Crtež je prikazan kao {viewLabels[view].toLowerCase()}{swing?`, krila se otvaraju ${openingDirectionLabels[direction].toLowerCase()}`:''}. Promenom pogleda crtež se okreće u ogledalu, pa levo i desno zamene strane. Podatak ide u specifikaciju za kancelariju.</p>
 </section>;
}
