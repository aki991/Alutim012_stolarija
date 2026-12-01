import type { AccessoryKind, Position } from './models';

export const accessories=[
 {key:'mosquito',label:'Komarnik',widthLabel:'Širina komarnika (mm)',heightLabel:'Visina komarnika (mm)'},
 {key:'sill',label:'Klupica',widthLabel:'Dužina klupice (mm)',heightLabel:'Dubina klupice (mm)'},
 {key:'drip',label:'Okapnica',widthLabel:'Dužina okapnice (mm)',heightLabel:'Dubina okapnice (mm)'},
] as const;

/** Rolo is the original mosquito net, so older positions without a type keep the existing "Komarnik" rate. */
export const mosquitoTypes={
 roll:{label:'Rolo',rate:'mosquito',minimumArea:1},
 pleated:{label:'Plise',rate:'mosquitoPleated',minimumArea:1},
 fixed:{label:'Fiksni',rate:'mosquitoFixed',minimumArea:1},
 american:{label:'Američki',rate:'mosquitoAmerican',minimumArea:0},
} as const;
export type MosquitoType=keyof typeof mosquitoTypes;
export const isMosquitoType=(value:unknown):value is MosquitoType=>typeof value==='string'&&Object.hasOwn(mosquitoTypes,value);
export const mosquitoTypeOf=(p:Pick<Position,'mosquitoType'>):MosquitoType=>p.mosquitoType??'roll';
export const hasMosquito=(p:Pick<Position,'mosquito'|'category'>)=>Boolean(p.mosquito||p.category==='Komarnici');
export const mosquitoLabel=(p:Pick<Position,'mosquitoType'>)=>`Komarnik ${mosquitoTypes[mosquitoTypeOf(p)].label.toLowerCase()}`;
/** Shutters are billed at least as 1 m² per piece. */
export const shutterMinimumArea=1;

export function hasMosquitoMotor(p:Position){
 return Boolean(p.mosquitoMotor&&(p.mosquito||p.category==='Komarnici'));
}

export function accessorySize(p:Position,kind:AccessoryKind):{width:number;height?:number}{
 const custom=p.accessoryDimensions?.[kind];
 return {width:custom?.width??(kind==='mosquito'?p.width-50:p.width),
  height:custom?.height??(kind==='mosquito'?p.height-10:undefined)};
}

export function accessoryDimensionPatch(p:Position,kind:AccessoryKind,axis:'width'|'height',value:number|undefined):Partial<Position>{
 const size={...p.accessoryDimensions?.[kind]};
 if(value===undefined)delete size[axis];else size[axis]=value;
 return {accessoryDimensions:{...p.accessoryDimensions,[kind]:size}};
}

export function resetAccessoryDimensions(p:Position,kind:AccessoryKind):Partial<Position>{
 const dimensions={...p.accessoryDimensions};delete dimensions[kind];
 return {accessoryDimensions:dimensions};
}

export function isAccessoryDimensions(value:unknown):boolean{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([kind,size])=>accessories.some(item=>item.key===kind)
  &&size&&typeof size==='object'&&!Array.isArray(size)
  &&Object.entries(size).every(([axis,number])=>(axis==='width'||axis==='height')&&typeof number==='number'&&Number.isFinite(number)&&Math.abs(number)<=1e8));
}

export function validateAccessories(p:Position):string[]{
 return accessories.filter(({key})=>p[key]).flatMap(({key,label})=>{
  const {width,height}=accessorySize(p,key);
  return !Number.isFinite(width)||width<=0||width>20000||height!==undefined&&(!Number.isFinite(height)||height<=0||height>20000)
   ?[`${label}: unesite mere od 1 do 20000 mm.`]:[];
 });
}
