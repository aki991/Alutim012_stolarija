import { bounds, validateGeometry } from '../custom/geometry';
import { centralWidth } from '../fixed-panels';
import { isModelLayout, maxModelDimension, panelHeightOf, weightTotal, type Movement } from '../model-layout';
import type { Job, Package, Position, Settings } from '../models';
import { accessorySize, hasMosquito, hasMosquitoMotor, mosquitoLabel, mosquitoTypeOf, mosquitoTypes, shutterMinimumArea, validateAccessories } from '../accessories';
import { openingBoxHeight, shutterMeasures, shutterTypes } from '../shutters';
import { isPortaDimension, isPortaRoyalConfig, portaSeriesById } from '../porta-royal';
import { positionMeasures } from './position-measures';
import { profileRateKeys, ratesForModel, supplementLabels, supplementRates, type SupplementRate } from './pricing-rates';
import { hasInstallationTotal, siteTravel, spreadSiteCosts } from './site-costs';
export const packages: Record<Package,{factor:number;description:string}> = {
 Standard:{factor:1,description:'Osnovni profil • odabrano staklo i okov'},
 Optimal:{factor:1.12,description:'Pretpostavljeni unapređeni profil • +12% na profil'},
 Premium:{factor:1.28,description:'Pretpostavljeni premium profil • +28% na profil'},
};
export const defaults: Settings = {technician:'Aleksandar Marković',vat:20,vatMode:'exclusive',prices:{PVC:110,ALU:175,Dvoslojno:32,Troslojno:52,Sigurnosno:68,hardware:24,secureHardware:42,shutter:48,mosquito:26,sill:16,installation:9,removal:6,transport:35,marginPercent:0,mosquitoPleated:30,mosquitoFixed:17.5,...supplementRates}};
export const euro = (n:number) => new Intl.NumberFormat('sr-Latn-RS',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
export const unitEuro = (n:number) => new Intl.NumberFormat('sr-Latn-RS',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:6}).format(n);
const measure=new Intl.NumberFormat('sr-Latn-RS',{maximumFractionDigits:3});
const movementRates:Partial<Record<Movement,SupplementRate>>={
 tilt:'tiltHardware',tiltLeft:'tiltHardware',tiltRight:'tiltHardware',
 slideLeft:'slideHardware',slideRight:'slideHardware',slideUp:'slideHardware',slideDown:'slideHardware',
 foldLeft:'foldHardware',foldRight:'foldHardware',pivotH:'pivotHardware',pivotV:'pivotHardware',pivotVLeft:'pivotHardware',pivotVRight:'pivotHardware',
 awning:'specialHardware',outBottom:'specialHardware',projected:'specialHardware',parallel:'specialHardware',doubleLeft:'specialHardware',doubleRight:'specialHardware',louvre:'specialHardware',
};

export function positionCost(p:Position,s:Settings,tier:Package='Standard',fixedInstallation=false) {
 const lines: {name:string;basis:string;amount:number}[]=[];
 const measures=positionMeasures(p);
 const portaRate=p.portaRoyal?s.portaRoyalPrices?.[p.portaRoyal.series]:undefined;
 if(!measures||p.portaRoyal&&portaRate===undefined){const unit=p.manualPrice??0;return {area:measures?.area??0,perimeter:measures?.perimeter??0,lines,calculated:0,unit,total:unit*p.quantity,requiresReview:p.manualPrice==null};}
 const {area,perimeter}=measures,pr=s.prices;
 const shutterRate=(p.shutterConfig&&pr[shutterTypes[p.shutterConfig.type].rate])??pr.shutter;
 const rateOf=(key:SupplementRate)=>pr[key]??supplementRates[key];
 /** Area priced per m²; shutters and most mosquito nets are billed at least as 1 m² per piece. */
 const addArea=(name:string,actual:number,minimum:number,rate:number)=>{
  const billed=Math.max(actual,minimum);
  lines.push({name,basis:`${actual.toFixed(2)} m²${billed>actual?` (obračun najmanje ${measure.format(minimum)} m²)`:''} × ${rate} €`,amount:billed*rate});
 };
 const mosquitoSpec=mosquitoTypes[mosquitoTypeOf(p)];
 const mosquitoRate=mosquitoSpec.rate==='mosquito'?pr.mosquito:pr[mosquitoSpec.rate]??defaults.prices[mosquitoSpec.rate];
 const addMosquito=(actual:number)=>{if(mosquitoRate!==undefined)addArea(mosquitoLabel(p),actual,mosquitoSpec.minimumArea,mosquitoRate);};
 const addSupplement=(key:SupplementRate,quantity:number)=>{
  if(quantity<=0)return;
  const [name,unit]=supplementLabels[key],rate=rateOf(key);
  lines.push({name,basis:`${measure.format(quantity)} ${unit==='krilo'&&quantity!==1?'krila':unit} × ${euro(rate)}`,amount:quantity*rate});
 };
 if(p.portaRoyal&&portaRate!==undefined){
  lines.push({name:`Porta Royal ${portaSeriesById(p.portaRoyal.series)!.name}`,basis:`1 kom. × ${euro(portaRate)}`,amount:portaRate});
 } else if (['Roletne','Komarnici','Klupice','Usluge'].includes(p.category)) {
  if(p.category==='Usluge')addSupplement('service',1);
  else if(p.category==='Komarnici')addMosquito(area);
  else if(p.category==='Roletne')addArea(p.category,area,shutterMinimumArea,shutterRate);
  else{const length=p.width/1000;lines.push({name:p.category,basis:`${length.toFixed(2)} m × ${pr.sill} €`,amount:length*pr.sill});}
 } else {
  const selectedProfile=p.profile as keyof typeof profileRateKeys|undefined;
  const profile=selectedProfile?.startsWith(p.material)&&Object.hasOwn(profileRateKeys,selectedProfile)?selectedProfile:p.material==='PVC'?'PVC 70 mm':'ALU termo profil';
  const [frameKey,sashKey]=profileRateKeys[profile];
  const factor=packages[tier].factor;
  let profileCost=0;
  for(const [key,length] of [[frameKey,measures.frame],[sashKey,measures.sash]] as const){
   if(length<=0)continue;
   const rate=rateOf(key),amount=length*rate*factor;
   lines.push({name:`${supplementLabels[key][0]} · ${tier}`,basis:`${measure.format(length)} m × ${euro(rate)} × ${factor}`,amount});
   profileCost+=amount;
  }
  if(p.color&&p.color!=='Bela')lines.push({name:`Boja profila · ${p.color}`,basis:`${euro(profileCost)} × ${rateOf('profileColor')}%`,amount:profileCost*rateOf('profileColor')/100});
  if(measures.glass>0)lines.push({name:p.glass+' staklo',basis:`${measures.glass.toFixed(2)} m² × ${pr[p.glass]} €`,amount:measures.glass*pr[p.glass]});
  addSupplement('panel',measures.panel);
  addSupplement('louvres',measures.louvres);
  addSupplement('divider',measures.divider);
  addSupplement(p.material==='PVC'?'bendPVC':'bendALU',measures.bend);
  if(measures.shaped)addSupplement('shapedInfill',1);
  const doorWings=measures.openings.filter(opening=>opening.door).length;
  const windowWings=measures.openings.length-doorWings;
  const secure=p.hardware==='Sigurnosni';
  if(windowWings) {
   const rate=secure?pr.secureHardware:pr.hardware;
   lines.push({name:secure?'Sigurnosni okov za prozore':'Standardni okov za prozore',basis:`${windowWings} ${windowWings===1?'krilo':'krila'} × ${euro(rate)}`,amount:windowWings*rate});
  }
  addSupplement(secure?'secureDoorHardware':'doorHardware',doorWings);
  const counts=new Map<SupplementRate,number>();
  for(const {movement} of measures.openings){const rate=movementRates[movement];if(rate)counts.set(rate,(counts.get(rate)??0)+1);}
  for(const [rate,count] of counts)addSupplement(rate,count);
  if(p.modelLayout&&measures.openings.length)for(const rate of ratesForModel(p.modelLayout))addSupplement(rate,1);
 }
 if(p.shutter&&p.category!=='Roletne'){
  const shutter=p.shutterConfig&&shutterMeasures(p,p.shutterConfig);
  const shutterArea=shutter?shutter.width*shutter.totalHeight/1e6:area;
  addArea('Roletna',shutterArea,shutterMinimumArea,shutterRate);
 }
 if(p.mosquito){const size=accessorySize(p,'mosquito');addMosquito(size.width*size.height!/1e6);}
 if(hasMosquitoMotor(p)&&pr.mosquitoMotor!==undefined)lines.push({name:'Motor za komarnik',basis:`1 kom. × ${pr.mosquitoMotor} €`,amount:pr.mosquitoMotor});
 if(p.sill){const length=accessorySize(p,'sill').width/1000;lines.push({name:'Klupica',basis:`${length.toFixed(2)} m × ${pr.sill} €`,amount:length*pr.sill});}
 if(p.drip&&pr.drip!==undefined){const length=accessorySize(p,'drip').width/1000;lines.push({name:'Okapnica',basis:`${length.toFixed(2)} m × ${pr.drip} €`,amount:length*pr.drip});}
 if(p.installation&&!fixedInstallation)lines.push({name:'Montaža',basis:`${perimeter.toFixed(2)} m × ${pr.installation} €`,amount:perimeter*pr.installation});
 if(p.removal)lines.push({name:'Demontaža',basis:`${perimeter.toFixed(2)} m × ${pr.removal} €`,amount:perimeter*pr.removal});
 if(p.extraCost)lines.push({name:p.extraWork||'Dodatni radovi',basis:'paušal',amount:p.extraCost});
 const baseCents=Math.round(lines.reduce((total,line)=>total+line.amount,0)*100);
 const marginPercent=pr.marginPercent??0;
 const marginCents=Math.round(baseCents*marginPercent/100);
 if(marginPercent>0)lines.push({name:'Marža',basis:`${euro(baseCents/100)} × ${measure.format(marginPercent)}%`,amount:marginCents/100});
 const calculated=(baseCents+marginCents)/100;
 const requiresReview=Boolean((p.drip&&pr.drip===undefined||hasMosquitoMotor(p)&&pr.mosquitoMotor===undefined||hasMosquito(p)&&mosquitoRate===undefined)&&p.manualPrice==null);
 const unit=p.manualPrice??(requiresReview?0:calculated);
 return {area,perimeter,lines,calculated,unit,total:unit*p.quantity,requiresReview};
}
export function jobTax(job:Job,s:Settings){return {vat:job.vat??s.vat,vatMode:job.vatMode??s.vatMode};}
const siteCentsOf=(job:Job)=>Math.round(siteTravel(job)*100)+Math.round((job.siteCosts?.installation??0)*100);
const validQuantity=(q:number)=>Number.isInteger(q)&&q>0&&q<=100;

/** Installation and travel follow each element's share of the price; without any prices they fall back to equal shares per piece. */
function siteCostShares(cents:number,bases:{total:number}[],quantities:number[]){
 const byPrice=spreadSiteCosts(cents,bases.map((base,i)=>validQuantity(quantities[i])?base.total:0));
 return byPrice.unallocated?spreadSiteCosts(cents,quantities.map(q=>validQuantity(q)?q:0)):byPrice;
}

export function calculate(job:Job,s:Settings) {
 const siteCents=siteCentsOf(job);
 const bases=job.positions.map(p=>positionCost(p,s,job.package,hasInstallationTotal(job)));
 const distribution=siteCostShares(siteCents,bases,job.positions.map(p=>p.quantity));
 const positions=job.positions.map((p,index)=>{
  const base=bases[index],share=distribution.shares[index]/100;
  const allocationUnit=p.quantity>0?share/p.quantity:0;
  return {...base,unit:base.unit+allocationUnit,calculated:base.calculated+allocationUnit,
   total:Math.round(base.total*100+distribution.shares[index])/100,allocationUnit,
   lines:share?[...base.lines,{name:'Uključeni troškovi posla',basis:`${p.quantity} ${p.quantity===1?'komad':'komada'}`,amount:allocationUnit}]:base.lines};
 });
 const elements=positions.reduce((sum,p)=>sum+Math.round(p.total*100),0)/100,services=(Math.round(job.extraCost*100)+Math.round(distribution.unallocated))/100;
 const subtotal=(Math.round(elements*100)+Math.round(services*100))/100,manual=job.manualTotal!=null;
 // Discounts apply to the original subtotal; increases apply after the discount.
 // A manual total is the final payable amount, including tax when applicable.
 const discount=manual?0:Math.min(subtotal,job.discountMode==='amount'?job.discount:subtotal*job.discount/100);
 const discounted=subtotal-discount;
 const surcharge=manual?0:job.surchargeMode==='amount'?(job.surcharge??0):discounted*(job.surcharge??0)/100;
 const after=discounted+surcharge,{vat,vatMode}=jobTax(job,s);
 const net=manual?(vatMode==='none'?job.manualTotal!:job.manualTotal!/(1+vat/100)):vatMode==='inclusive'?after/(1+vat/100):after;
 const tax=vatMode==='none'?0:manual?job.manualTotal!-net:vatMode==='inclusive'?after-net:net*vat/100;
 return {positions,elements,services,subtotal,discount,surcharge,net,tax,total:manual?job.manualTotal!:net+tax,manual,vat,vatMode,hasUnpriced:!manual&&positions.some(p=>p.requiresReview)};
}
/**
 * Manual base price per piece that shows as `finalUnit` once the job's installation and travel are added.
 * The cost share grows with the price itself, so the base is found by bisection on the same share rule.
 */
export function manualBaseForUnit(job:Job,p:Position,s:Settings,finalUnit:number){
 const cents=siteCentsOf(job);
 if(!cents||!validQuantity(p.quantity))return finalUnit;
 const positions=[...job.positions];
 let index=positions.findIndex(position=>position.id===p.id);
 if(index<0){positions.push(p);index=positions.length-1;}else positions[index]=p;
 const bases:{total:number}[]=positions.map(position=>positionCost(position,s,job.package,hasInstallationTotal(job)));
 const quantities=positions.map(position=>position.quantity);
 const unitAt=(manual:number)=>{
  const weights=[...bases];weights[index]={total:manual*p.quantity};
  return manual+siteCostShares(cents,weights,quantities).shares[index]/100/p.quantity;
 };
 if(unitAt(0)>=finalUnit)return 0;
 let low=0,high=finalUnit;
 for(let step=0;step<60;step++){const middle=(low+high)/2;if(unitAt(middle)<=finalUnit)low=middle;else high=middle;}
 return Math.abs(unitAt(high)-finalUnit)<Math.abs(unitAt(low)-finalUnit)?high:low;
}

export function positionCostInJob(job:Job,p:Position,s:Settings){
 const index=job.positions.findIndex(position=>position.id===p.id),positions=[...job.positions];
 if(index<0)positions.push(p);else positions[index]=p;
 return calculate({...job,positions},s).positions[index<0?positions.length-1:index];
}
export function validatePosition(p:Position):string[] {
 const errors:string[]=validateAccessories(p);
 if(typeof p.name!=='string'||!p.name.trim())errors.push('Unesite naziv elementa.');
 if(p.doorBottom!==undefined&&!['alu24','frame','none'].includes(p.doorBottom))errors.push('Izaberite ALU prag 24 mm, ram u krug ili bez praga.');
 if(p.portaRoyal){
  if(!isPortaRoyalConfig(p.portaRoyal))errors.push('Proverite seriju, dekor, tip i opremu sobnih vrata.');
  if(!p.name.trim())errors.push('Unesite naziv pozicije.');
  if(![p.width,p.height].every(isPortaDimension))errors.push('Unesite širinu i visinu otvora u milimetrima.');
  if(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>100)errors.push('Količina mora biti ceo broj od 1 do 100.');
  return errors;
 }
 if(p.shutterConfig){
  const {boxHeight,mount}=p.shutterConfig;
  const {frameHeight}=shutterMeasures(p,p.shutterConfig);
  if(p.category==='Roletne'&&boxHeight>=p.height)errors.push('Visina kutije mora biti manja od ukupne visine roletne.');
  else if(p.shutter&&mount==='overlay'&&boxHeight>=frameHeight)errors.push('Visina kutije mora biti manja od visine rama.');
  else if(p.shutter&&mount==='inside'&&frameHeight<200)errors.push('Posle odbitka kutije mora ostati najmanje 200 mm visine rama.');
 }
 if(p.modelLayout){
  if(![p.width,p.height].every(n=>Number.isFinite(n)&&n>=200&&n<=maxModelDimension))errors.push(`Širina i visina moraju biti između 200 i ${maxModelDimension} mm.`);
  if(!isModelLayout(p.modelLayout)||p.modelLayout.rows.every(row=>row.cells.every(cell=>cell.infill==='space')))errors.push('Proverite raspored polja.');
  else for(const row of p.modelLayout.rows){const height=p.height*row.weight/weightTotal(p.modelLayout.rows);if(row.cells.some(cell=>cell.infill==='glassPanel'&&(panelHeightOf(cell,height)<1||panelHeightOf(cell,height)>height-1)))errors.push('Visina parapeta mora biti manja od visine polja; za staklo mora ostati najmanje 1 mm.');}
  if(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>100)errors.push('Količina mora biti ceo broj od 1 do 100.');
  return errors;
 }
 if(p.customGeometry){const frame=p.customFrameMm??70;if(!Number.isFinite(frame)||frame<20||frame>150)errors.push('Širina rama mora biti između 20 i 150 mm.');if(Math.min(p.width,p.height)<=2*frame)errors.push('Ram je preširok za zadate mere elementa.');errors.push(...validateGeometry(p.customGeometry));const b=bounds(p.customGeometry);if(b.width<200||b.height<200||b.width>20000||b.height>20000)errors.push('Širina i visina oblika moraju biti između 200 i 20000 mm.');if(Math.abs(p.width-b.width)>.001||Math.abs(p.height-b.height)>.001)errors.push('Sačuvane mere ne odgovaraju geometriji.');if(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>100)errors.push('Količina mora biti ceo broj od 1 do 100.');return errors;}
 if(!Number.isFinite(p.width)||p.width<200||p.width>6000)errors.push('Širina mora biti između 200 i 6000 mm.');
 if(!Number.isFinite(p.height)||p.height<200||p.height>3500)errors.push('Visina mora biti između 200 i 3500 mm.');
 if(p.combination&&(![1,2].includes(p.combination.doorLeaves??1)||![1,2].includes(p.segments.length-(p.combination.doorLeaves??1))))errors.push('Vrata i prozor u kombinaciji mogu imati jedno ili dva krila.');
 if(p.combination&&(!Number.isInteger(p.combination.windowHeight)||p.combination.windowHeight<200||p.combination.windowHeight+openingBoxHeight(p,'window')>p.height+openingBoxHeight(p)))errors.push('Visina prozora mora biti najmanje 200 mm, a otvor za prozor najviše visok kao otvor za vrata.');
 if(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>100)errors.push('Količina mora biti ceo broj od 1 do 100.');
 const panels=p.fixedPanels;
 if(panels&&Object.values(panels).some(value=>!Number.isInteger(value)||value<0||value>0&&value<100))errors.push('Fiksno polje mora imati najmanje 100 mm.');
 if(panels&&p.height-panels.top-panels.bottom<200)errors.push('Između gornjeg i donjeg polja mora ostati najmanje 200 mm.');
 if(panels?.bottom&&(p.category==='Vrata'||p.category==='Ulazna vrata'||p.elementType==='balkonska'))errors.push('Vrata ne mogu imati donje fiksno polje.');
 if(Math.abs(p.segments.reduce((sum,s)=>sum+s.width,0)-centralWidth(p.width,panels))>1)errors.push('Zbir širina segmenata mora odgovarati ukupnoj širini.');
 if(p.segments.some(s=>!Number.isFinite(s.width)||s.width<100))errors.push('Svaki segment mora biti širok najmanje 100 mm.');
 return errors;
}

export const reviewPrice='Proverite mere elementa';
/** Items whose rate can be left empty in the price list ("Cena po upitu"). */
const pendingRateItems=(p:Position)=>[p.drip&&'okapnice',hasMosquitoMotor(p)&&'motora za komarnik',hasMosquito(p)&&mosquitoTypeOf(p)==='american'&&'američkog komarnika'].filter((item):item is string=>Boolean(item));
export const positionReviewLabel=(p?:Position)=>{
 if(!p)return reviewPrice;
 if(p.portaRoyal)return 'Cena po upitu';
 const items=pendingRateItems(p);
 return items.length>1?'Cena dodatne opreme po upitu':items.length?`Cena ${items[0]} po upitu`:reviewPrice;
};
export const hasPendingRateItem=(p:Position)=>Boolean(p.portaRoyal)||pendingRateItems(p).length>0;
export function positionPriceLabel(price:ReturnType<typeof positionCost>,p?:Position){return price.requiresReview?positionReviewLabel(p):euro(price.total);}
export function jobReviewLabel(job:Job,calc:ReturnType<typeof calculate>){return job.positions.some((position,i)=>hasPendingRateItem(position)&&calc.positions[i].requiresReview)?'Neke stavke čekaju potvrdu cene':reviewPrice;}
export function jobPriceLabel(job:Job,settings:Settings){const c=calculate(job,settings);return c.hasUnpriced?'Cena za proveru':euro(c.total);}
