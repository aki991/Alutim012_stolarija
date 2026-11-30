import type { Position } from './models';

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
