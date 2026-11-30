import type { Opening, Position, Segment } from './models';
import { centralWidth, noPanels } from './fixed-panels';
import { maxModelCells, maxModelDimension, weightTotal, type Infill, type Movement } from './model-layout';

export type FieldSide='left'|'right';
/** segments: window, fixed and sliding leaves · door: fixed side panel or a window next to the door · model: a new column in every row. */
export type AddFieldKind='segments'|'door'|'model';
export interface NewField { side:FieldSide; width:number; opening:Opening; movement?:Movement; infill?:Infill; keepTotal:boolean }

export const maxSegments=6;
const maxWidth=6000;
const round=(value:number)=>Math.round(value*100)/100;

const isDoorElement=(p:Position)=>p.category!=='Klizni sistemi'&&(p.category==='Vrata'||p.category==='Ulazna vrata'||p.elementType==='vrata'||p.elementType==='balkonska');

export function addFieldKind(p:Position):AddFieldKind|null{
 if(p.customGeometry||p.combination||p.portaRoyal)return null;
 if(['Roletne','Komarnici','Klupice','Usluge','Sobna vrata'].includes(p.category))return null;
 if(p.modelLayout)return 'model';
 return isDoorElement(p)?'door':'segments';
}

export function openingChoices(p:Position):Opening[]{
 return p.category==='Klizni sistemi'?['Fiksno','Klizno']:['Fiksno','Levo','Desno','Levo + kip','Desno + kip','Kip'];
}

const fieldCount=(p:Position)=>p.modelLayout
 ?Math.max(...p.modelLayout.rows.map(row=>row.cells.length))
 :p.segments.length+Number((p.fixedPanels?.left??0)>0)+Number((p.fixedPanels?.right??0)>0);

/** A new field as wide as the others would be if all fields were equal; beside a door a typical side field. */
export const defaultFieldWidth=(p:Position)=>addFieldKind(p)==='door'?400:Math.round(p.width/(fieldCount(p)+1));

/** Scale leaves to a new total, keeping their proportions and an exact sum. */
function scaleSegments(segments:Segment[],total:number):Segment[]{
 const old=segments.reduce((sum,s)=>sum+s.width,0);
 const next=segments.map(s=>({...s,width:round(old>0?s.width*total/old:total/segments.length)}));
 next[next.length-1].width=round(total-next.slice(0,-1).reduce((sum,s)=>sum+s.width,0));
 if(next.some(s=>s.width<100))throw Error('Postojeća polja bi bila uža od 100 mm. Smanjite novo polje ili povećajte ukupnu širinu.');
 return next;
}

const tooNarrow='Susedno polje bi bilo uže od 100 mm. Smanjite novo polje ili povećajte ukupnu širinu.';

/** Take width from the field on the side where the new one is added; the other fields keep their size. */
function takeFromEdge<T>(items:T[],left:boolean,width:number,get:(item:T)=>number,set:(item:T,value:number)=>T):T[]{
 const index=left?0:items.length-1,value=round(get(items[index])-width);
 if(value<100)throw Error(tooNarrow);
 return items.map((item,i)=>i===index?set(item,value):item);
}

/** Add a field beside the element. With keepTotal the new field takes its width from the neighbouring field (door leaves shrink evenly). */
export function addField(p:Position,field:NewField):Position{
 const kind=addFieldKind(p);
 if(!kind)throw Error('Ovom elementu ne može da se doda polje.');
 const width=Math.round(field.width);
 if(!Number.isFinite(width)||width<100)throw Error('Novo polje mora biti široko najmanje 100 mm.');
 const total=field.keepTotal?p.width:p.width+width;
 const limit=kind==='model'?maxModelDimension:maxWidth;
 if(total>limit)throw Error(`Ukupna širina može biti najviše ${limit} mm.`);
 if(field.keepTotal&&p.width-width<100)throw Error('Novo polje je šire od celog elementa.');
 const left=field.side==='left';

 if(kind==='model'){
  const layout=p.modelLayout!;
  if(layout.rows.some(row=>row.cells.length>=maxModelCells))throw Error(`Red može imati najviše ${maxModelCells} polja.`);
  const rows=layout.rows.map(row=>{
   // Work in millimetres, then store them as weights of the new total width.
   const rowTotal=weightTotal(row.cells);
   let cells=row.cells.map(cell=>({...cell,weight:p.width*cell.weight/rowTotal}));
   if(field.keepTotal)cells=takeFromEdge(cells,left,width,cell=>cell.weight,(cell,weight)=>({...cell,weight}));
   const cell={movement:field.movement??'fixed',infill:field.infill??'glass',weight:width};
   return {...row,cells:left?[cell,...cells]:[...cells,cell]};
  });
  const cornerAfter=layout.cornerAfter===undefined?undefined:layout.cornerAfter+(left?1:0);
  return {...p,width:total,segments:[{...p.segments[0],width:total}],modelLayout:{...layout,rows,...(cornerAfter===undefined?{}:{cornerAfter})}};
 }

 const panels=p.fixedPanels??noPanels;
 if(kind==='door'&&field.opening==='Fiksno'){
  if(panels[field.side]>0)throw Error('Na toj strani već postoji fiksno polje. Njegovu širinu menjajte na koti.');
  const central=centralWidth(p.width,panels);
  const segments=field.keepTotal?scaleSegments(p.segments,central-width):p.segments;
  return {...p,width:total,segments,fixedPanels:{...panels,[field.side]:width}};
 }

 if(kind==='door'){
  // An opening window next to a door is the door + window combination.
  if(Object.values(panels).some(value=>value>0))throw Error('Vrata sa fiksnim poljima ne mogu dobiti prozor sa otvaranjem. Izaberite Fiksno ili prvo uklonite fiksna polja.');
  if(p.segments.length>2)throw Error('Prozor se može dodati samo uz jednokrilna ili dvokrilna vrata.');
  const door=field.keepTotal?scaleSegments(p.segments,p.width-width):p.segments;
  const next:Position={...p,width:total,elementType:'kombinacija',segments:[...door,{width,opening:field.opening}],combination:{windowHeight:p.height,windowSide:field.side,alignment:'bottom',doorLeaves:door.length}};
  delete next.fixedPanels;
  // The shutter keeps belonging to the door; in a combination it would otherwise move to the window.
  if(next.shutterConfig)next.shutterConfig={...next.shutterConfig,part:'door'};
  return next;
 }

 if(p.segments.length>=maxSegments)throw Error(`Element može imati najviše ${maxSegments} polja.`);
 const existing=field.keepTotal?takeFromEdge(p.segments,left,width,s=>s.width,(s,value)=>({...s,width:value})):p.segments;
 const added:Segment={width,opening:field.opening};
 return {...p,width:total,segments:left?[added,...existing]:[...existing,added]};
}
