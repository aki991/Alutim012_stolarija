import type { Opening, Position } from './models';
import type { Movement } from './model-layout';
import { mirrorGeometry } from './custom/geometry';
import { doorLeafCount } from './combination';

export type ElementView='outside'|'inside';
export type OpeningDirection='inward'|'outward';
export const viewLabels:Record<ElementView,string>={outside:'Pogled spolja',inside:'Pogled iznutra'};
export const openingDirectionLabels:Record<OpeningDirection,string>={inward:'Ka unutra',outward:'Ka spolja'};

/** Elements without a choice are drawn as seen from outside. */
export const elementView=(p:Pick<Position,'view'>):ElementView=>p.view??'outside';
/** Leaves open inwards unless the field team says otherwise. */
export const openingDirectionOf=(p:Pick<Position,'openingDirection'>):OpeningDirection=>p.openingDirection??'inward';

/** Shutters, mosquito nets, sills, services and Porta Royal interior doors have no sketch view to choose. */
export const supportsView=(p:Position)=>!p.portaRoyal&&!['Roletne','Komarnici','Klupice','Usluge'].includes(p.category);

/** Inward or outward only matters for hinged or tilting leaves, not for fixed or sliding fields. */
export function hasSwingLeaves(p:Position){
 if(!supportsView(p))return false;
 if(p.customGeometry)return (p.customGeometry.openings?.length??0)>0;
 if(p.modelLayout)return p.modelLayout.rows.some(row=>row.cells.some(cell=>cell.infill!=='space'&&cell.movement!=='fixed'&&!cell.movement.startsWith('slide')));
 return p.segments.some(s=>s.opening!=='Fiksno'&&s.opening!=='Klizno');
}

/** Line for the office specification, e.g. "Pogled spolja · Otvaranje ka unutra". */
export function viewSpecification(p:Position){
 if(!supportsView(p))return undefined;
 const view=viewLabels[elementView(p)];
 return hasSwingLeaves(p)?`${view} · Otvaranje ${openingDirectionLabels[openingDirectionOf(p)].toLowerCase()}`:view;
}

const mirroredOpenings:Partial<Record<Opening,Opening>>={'Levo':'Desno','Desno':'Levo','Levo + kip':'Desno + kip','Desno + kip':'Levo + kip'};
const mirroredMovements:Partial<Record<Movement,Movement>>={
 left:'right',right:'left',tiltLeft:'tiltRight',tiltRight:'tiltLeft',outLeft:'outRight',outRight:'outLeft',
 pivotVLeft:'pivotVRight',pivotVRight:'pivotVLeft',doubleLeft:'doubleRight',doubleRight:'doubleLeft',
 slideLeft:'slideRight',slideRight:'slideLeft',foldLeft:'foldRight',foldRight:'foldLeft',sectionalLeft:'sectionalRight',sectionalRight:'sectionalLeft',
};
const mirrorSegments=(segments:Position['segments'])=>[...segments].reverse().map(s=>({...s,opening:mirroredOpenings[s.opening]??s.opening}));

/**
 * The same element seen from the other side: leaves, fields and opening sides swap left and right.
 * Shutter cord and motor sides are always given as seen from inside, so they do not change.
 */
export function mirrorPosition(p:Position):Partial<Position>{
 const patch:Partial<Position>={};
 if(p.customGeometry)patch.customGeometry=mirrorGeometry(p.customGeometry);
 if(p.modelLayout){
  const rows=p.modelLayout.rows.map(row=>({...row,cells:[...row.cells].reverse().map(cell=>({...cell,movement:mirroredMovements[cell.movement]??cell.movement}))}));
  const corner=p.modelLayout.cornerAfter;
  patch.modelLayout={...p.modelLayout,rows,...(corner!==undefined?{cornerAfter:rows[0].cells.length-corner}:{})};
 }
 if(p.combination){
  const doorLeaves=doorLeafCount(p);
  patch.segments=[...mirrorSegments(p.segments.slice(0,doorLeaves)),...mirrorSegments(p.segments.slice(doorLeaves))];
  patch.combination={...p.combination,windowSide:p.combination.windowSide==='left'?'right':'left'};
 }else if(!p.customGeometry&&!p.modelLayout)patch.segments=mirrorSegments(p.segments);
 if(p.fixedPanels)patch.fixedPanels={...p.fixedPanels,left:p.fixedPanels.right,right:p.fixedPanels.left};
 if(p.mainLeaf)patch.mainLeaf=p.mainLeaf==='left'?'right':'left';
 return patch;
}

/** Choosing the other view redraws the sketch as seen from that side. */
export function withView(p:Position,view:ElementView):Partial<Position>{
 if(!supportsView(p)||elementView(p)===view)return {view};
 return {...mirrorPosition(p),view};
}
