import { doorBottomLabel } from '../door-bottom';
import { combinationParts, mainLeafText } from '../combination';
import { elementView, viewLabels, viewSpecification } from '../view-orientation';
import { formatMeasurementDate } from './measurement-schedule';
import { accessories, accessorySize, hasMosquitoMotor, mosquitoLabel } from '../accessories';
import { panelLabels, type PanelSide } from '../fixed-panels';
import { customOpeningLabel, openingRegions } from '../custom/openings';
import { customKindLabel, customInfillOf } from '../models';
import { contourAngles, edgeArc, edgeLength, ends, fmt, formatAngle } from '../custom/geometry';
import { renderToStaticMarkup } from 'react-dom/server';
import type { jsPDF as PDF } from 'jspdf';
import type { Job, Position, Settings } from '../models';
import { Drawing } from '../components/Drawing';
import { calculate, jobTax, euro, unitEuro, validatePosition, jobReviewLabel, positionReviewLabel } from './calculation';
import { hasGlass, infills, movements, panelHeightOf, weightTotal } from '../model-layout';
import { openingBoxHeight, shutterBoxShapeLabels, shutterEquipmentLabel, shutterMeasures, shutterMounts, shutterOf, shutterTypes } from '../shutters';
import { portaDecorName, portaDirection, portaFills, portaGlazing, portaHandles, portaHinges, portaLocks, portaOptions, portaTechnical, portaVariant } from '../porta-royal';
import { registerPdfFonts } from './pdf-fonts';
function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Slika nije dostupna. Proverite podatke o fotografijama.'));i.src=src;});}
async function drawingImage(p:Position){const svg=renderToStaticMarkup(<Drawing position={p}/>).replace(/style="[^"]*"/,'').replace('<svg ','<svg width="920" height="730" ');const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);try{const i=await loadImage(url),c=document.createElement('canvas');c.width=920;c.height=730;c.getContext('2d')!.drawImage(i,0,0,920,730);return c.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}}
async function logoImage(){const img=await loadImage('/assets/reference.png');const c=document.createElement('canvas');c.width=508;c.height=162;c.getContext('2d')!.drawImage(img,1387,329,254,81,0,0,508,162);return c.toDataURL('image/png');}
/**
 * Factor that spreads the increase over the customer's item prices.
 * A percentage discount is shown on the raised prices, so the discounted base carries the increase;
 * a fixed discount stays the same amount, so the whole subtotal carries it.
 */
export function customerPriceFactor(job:Job,c:ReturnType<typeof calculate>){
 if(c.manual||!c.surcharge)return 1;
 const base=job.discountMode==='amount'?c.subtotal:c.subtotal-c.discount;
 return base>0?(base+c.surcharge)/base:1;
}

export async function makeDocument(job:Job,settings:Settings,kind:'kupac'|'kancelarija'):Promise<File> {
 if(!job.positions.length)throw Error('Dodajte najmanje jednu poziciju.');
 if(job.positions.some(p=>validatePosition(p).length))throw Error('Proverite mere i zbir segmenata u specifikaciji pre izvoza.');
 const showPrices=settings.showPrices!==false;
 const taxSettings=jobTax(job,settings);const {jsPDF}=await import('jspdf');const doc:PDF=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 await registerPdfFonts(doc);
 const logo=await logoImage();doc.setProperties({title:`${kind==='kupac'?'Ponuda':'Specifikacija'} ${job.id}`,author:'ALU TIM 012',subject:'Demonstraciona terenska specifikacija'});
 const emblemResponse = await fetch('/assets/logo.png');
 if (!emblemResponse.ok) throw Error('Logo za PDF nije dostupan.');
 const emblem = new Uint8Array(await emblemResponse.arrayBuffer());
 const title=kind==='kupac'?'Ponuda za kupca':'Specifikacija za kancelariju';let y=0;
 function header(){doc.setFillColor('#590c14');doc.rect(0,0,210,33,'F');doc.addImage(emblem,'PNG',16,4.5,24,24);doc.addImage(logo,'PNG',45,7,55,17.5);doc.setFont('Arial','normal');doc.setTextColor('#ffffff');doc.setFontSize(9);doc.text('ALU & PVC STOLARIJA',194,15,{align:'right'});doc.setFontSize(8);doc.text('TERENSKA SPECIFIKACIJA',194,22,{align:'right'});y=45;doc.setTextColor('#243039');}
 const ensure=(height:number)=>{if(y+height>276){doc.addPage();header();}};
 function text(value:string,size=9,bold=false,indent=16,width=178){doc.setFont('Arial',bold?'bold':'normal');doc.setFontSize(size);const lines=doc.splitTextToSize(String(value||'-'),width) as string[];for(const line of lines){ensure(size*.5+2);doc.text(line,indent,y);y+=size*.44+1.8;}}
 function rule(){ensure(5);doc.setDrawColor('#e0e4e6');doc.line(16,y,194,y);y+=6;}
 header();text(title,21,true);text(`${job.id}  |  Datum merenja: ${(job.measuredOn||job.date)?formatMeasurementDate(job.measuredOn||job.date):'Nije naveden'}`,9);y+=3;
 if(job.completionDeadline)text(`Rok završetka: ${formatMeasurementDate(job.completionDeadline)}`,9,true);
 if(kind==='kancelarija'){if(job.measuredOn)text(`Izmereno: ${formatMeasurementDate(job.measuredOn)}`,9);if(job.completedOn)text(`Završeno: ${formatMeasurementDate(job.completedOn)}`,9);if(job.installedOn)text(`Ugrađeno: ${formatMeasurementDate(job.installedOn)}`,9);}
 text(job.customer.name,12,true);text(job.customer.address);text(`Telefon: ${job.customer.phone||'-'}  |  Email: ${job.customer.email||'-'}`);text(`Objekat: ${job.customer.building}  |  Majstor: ${job.technician}`);
 if(showPrices)text(`Demo paket: ${job.package}. Cene su ${taxSettings.vatMode==='inclusive'?'sa uključenim PDV-om':taxSettings.vatMode==='exclusive'?'bez PDV-a; porez se dodaje u pregledu':'bez obračuna PDV-a'}.`,8);rule();
 const c=calculate(job,settings);
 // The customer never sees the increase as its own line: it is folded into the item prices so the offer still adds up.
 const priceFactor=kind==='kupac'?customerPriceFactor(job,c):1;
 const shown=(amount:number)=>amount*priceFactor;
 for(let i=0;i<job.positions.length;i++){
  const p=job.positions[i],price=c.positions[i],shutter=shutterOf(p),boxInHeight=openingBoxHeight(p),door=p.portaRoyal;ensure(88);text(`${String(i+1).padStart(2,'0')}  ${p.name}`,11,true);const start=y;
  doc.addImage(await drawingImage(p),'PNG',15,start,69,55);y=start+5;
  text(`${fmt(p.width)} × ${fmt(p.height+boxInHeight)} mm${boxInHeight||door?' (otvor)':''}  |  ${p.quantity} kom`,10,true,88,104);
  if(!door)text(p.category==='Roletne'?`Boja: ${p.color}`:`${p.material} · ${p.profile||(p.material==='PVC'?'PVC 70 mm':'ALU termo profil')}, ${p.color}`,9,false,88,104);
  const details=door||p.category==='Roletne'?'':p.customGeometry?`${customInfillOf(p)==='panel'?'Puni panel':p.glass+' staklo'}, ${customKindLabel(p.customKind).toLowerCase()}`:p.modelLayout?[p.name.startsWith(p.modelLayout.system)?null:p.modelLayout.system,p.modelLayout.rows.some(row=>row.cells.some(cell=>hasGlass(cell.infill)))?`${p.glass} staklo`:null].filter(Boolean).join(' · '):`${p.glass} staklo, ${p.hardware.toLowerCase()} okov`;
  if(details)text(details,9,false,88,104);
  if(door){
   const variant=portaVariant(door)!,spec=portaTechnical(variant.series);
   text(`Porta Royal · ${variant.series.name} · Tip ${variant.code}`,9,true,88,104);
   text(`${portaDecorName(door)} · ${portaDirection(door)}`,9,false,88,104);
   text(`${spec.frame} · ${portaFills[door.fill]}`,9,false,88,104);
   if(door.wall)text(`Debljina zida ${fmt(door.wall)} mm`,9,false,88,104);
  }
  const extras=[p.mosquito?mosquitoLabel(p).toLowerCase():'',p.sill?'klupica':'',p.drip?'okapnica':'',p.installation?'montaža':'',p.removal?'demontaža':''].filter(Boolean).join(', ');
  if(p.category==='Komarnici')text(`Tip: ${mosquitoLabel(p).toLowerCase()}`,9,false,88,104);
  if(extras)text(`Uključeno: ${extras}`,8,false,88,104);
  if(showPrices){if(price.requiresReview)text(positionReviewLabel(p),10,true,88,104);else{text(`${p.manualPrice!==null?'Ručno / kom':'Jedinično'}: ${unitEuro(shown(price.unit))}`,9,false,88,104);text(`Ukupno: ${euro(shown(price.total))}`,10,true,88,104);}}y=Math.max(y,start+58);
  for(const {key,label} of accessories.filter(({key})=>p[key])){
   const size=accessorySize(p,key);
   text(key==='mosquito'?`${mosquitoLabel(p)}: ${fmt(size.width)} × ${fmt(size.height!)} mm`:`${label}: dužina ${fmt(size.width)} mm${size.height!==undefined?` · dubina ${fmt(size.height)} mm`:''}`,9);
  }
  if(hasMosquitoMotor(p))text('Komarnik: sa motorom',9);
  const bottomLabel=doorBottomLabel(p);
  if(bottomLabel){text(`Donji deo vrata: ${bottomLabel}`,9,true);if(p.doorBottom==='alu24')text(`Ukupna visina vrata ${fmt(p.height)} mm uključuje prag od 24 mm.`,9);}
  if(p.modelLayout){
   const rows=p.modelLayout.rows;
   rows.forEach((row,r)=>row.cells.forEach((cell,c)=>{
    if(cell.infill!=='glassPanel')return;
    const height=p.height*row.weight/weightTotal(rows),width=p.width*cell.weight/weightTotal(row.cells),panel=panelHeightOf(cell,height);
    text(`Polje ${r+1}.${c+1} · Staklo: ${fmt(width)} × ${fmt(height-panel)} mm · Parapet: ${fmt(width)} × ${fmt(panel)} mm`,9);
   }));
  }
  if(door){
   const variant=portaVariant(door)!,spec=portaTechnical(variant.series);
   const options=[door.hinge&&`Šarke ${portaHinges[door.hinge]}`,door.lock&&`Brava ${portaLocks[door.lock]}`,door.handle&&`Kvaka ${portaHandles[door.handle]}`,door.cutout&&`Otvor ${door.cutout}`,door.glazing&&`Staklići ${portaGlazing[door.glazing]}`,door.threshold&&portaOptions.threshold,door.vent&&portaOptions.vent].filter(Boolean);
   if(options.length)text(options.join(' · '),9);
   if(kind==='kancelarija'){
    text(`Krilo ${spec.leaf} · Završna obrada ${spec.surface}${spec.trim?` · Pervajz ${spec.trim}`:''}`,9);
    if(spec.detail)text(spec.detail,9);
    text(`Raspon debljine zida ${spec.wall}${spec.limit?` · ${spec.limit}`:''}`,9);
    if(spec.standardSizes)text('Standardne mere proizvođača 690, 790 ili 890 × 2.060 mm · dostupna izrada po meri',9);
    text(`Kataloški ID ${variant.id} · ${variant.series.source}`,8);
   }
  }
  if(p.customGeometry?.openings?.length){
   const marks=p.customGeometry.openings;
   const openings=openingRegions(p.customGeometry).map((region,index)=>{
    const mark=marks.find(mark=>mark.region===region.id);
    return mark?`Polje ${index+1}: ${customOpeningLabel(mark)}`:'';
   }).filter(Boolean);
   if(openings.length)text(`Otvaranje (pogled kao na crtežu): ${openings.join(', ')}.`,9,true);
  }
  if(p.customGeometry||p.modelLayout)text('Terenska skica — potrebna tehnička provera',9,true);
  if(p.extraWork)text(`Dodatni radovi: ${p.extraWork}${showPrices?` (${euro(p.extraCost)} / kom)`:''}`);
  if(p.combination){
   const parts=combinationParts(p);
   const leaves=(list:Position['segments'])=>list.length>1?list.map((s,k)=>`krilo ${k+1}: ${fmt(s.width)} mm ${s.opening}`).join(', '):list[0].opening;
   text(`Vrata${parts.doorLeaves>1?' (dvokrilna)':''}: ${fmt(parts.doorWidth)} × ${fmt(p.height)} mm / ${leaves(parts.door)}`,9);
   text(`Prozor ${p.combination.windowSide==='left'?'levo':'desno'}${parts.windowLeaves>1?' (dvokrilni)':''}: ${fmt(parts.windowWidth)} × ${fmt(p.combination.windowHeight)} mm / ${leaves(parts.window)}`,9);
   text(`Poravnanje: ${p.combination.alignment==='top'?'gornja ivica':'donja ivica'}`,9);
  }
  const mainLeaf=mainLeafText(p);
  if(mainLeaf)text(mainLeaf,9,true);
  if(shutter){
   const {part,width,totalHeight,frameHeight,openingHeight}=shutterMeasures(p,shutter);
   const target=p.combination?` na delu ${part==='window'?'prozor':'vrata'}`:'';
   text(`Roletna${target} · ${shutterTypes[shutter.type].label} · ${shutterMounts[shutter.mount]}`,9,true);
   text(`Mera roletne ${fmt(width)} × ${fmt(totalHeight)} mm · Visina kutije ${fmt(shutter.boxHeight)} mm${shutter.shape?` · ${shutterBoxShapeLabels[shutter.shape]}`:''}`,9);
   const equipment=shutterEquipmentLabel(shutter);if(equipment)text(equipment,9);
   if(!p.shutterConfig)text('Predloženi prikaz roletne · tip i mere kutije čekaju potvrdu',8);
   if(p.category!=='Roletne'&&shutter.mount==='inside')text(`Visina otvora ${fmt(openingHeight)} mm = ram ${fmt(frameHeight)} mm + kutija ${fmt(shutter.boxHeight)} mm`,9);
  }
  if(kind==='kancelarija'){
   const viewLine=viewSpecification(p);
   if(viewLine)text(viewLine,9,true);
   if(p.customGeometry){
    const angles=contourAngles(p.customGeometry);
    if(angles.length)text(`Unutrašnji uglovi · ${angles.map(({vertex,degrees})=>`(${fmt(vertex.x)}, ${fmt(vertex.y)}) ${formatAngle(degrees)}`).join(' · ')}`,9);
   }
   if(p.modelLayout){
    const {rows,cornerAfter}=p.modelLayout;
    if(cornerAfter){const left=p.width*weightTotal(rows[0].cells.slice(0,cornerAfter))/weightTotal(rows[0].cells);text(`Ugao 90° · razvijeni pogled · levi krak ${fmt(left)} mm · desni krak ${fmt(p.width-left)} mm`,9,true);}
    else text(`Raspored polja · ${viewLabels[elementView(p)].toLowerCase()}`,9,true);
    rows.forEach((row,j)=>{
     const height=fmt(p.height*row.weight/weightTotal(rows));
     const total=weightTotal(row.cells);
     row.cells.forEach((cell,k)=>text(`Polje ${j+1}.${k+1}: ${fmt(p.width*cell.weight/total)} × ${height} mm · ${infills[cell.infill]}${cell.infill==='space'?'':` · ${movements[cell.movement]}`}`,9));
    });
   }
   if(p.fixedPanels){
    const panels=p.fixedPanels;
    const labels=(Object.keys(panelLabels) as PanelSide[]).filter(side=>panels[side]>0).map(side=>`${panelLabels[side]} ${panels[side]} mm`);
    if(labels.length)text(labels.join(' · '),9);
   }
   if(!door&&!p.customGeometry&&!p.combination&&!p.modelLayout)text(`Krila: ${p.segments.map((s,k)=>`${k+1}: ${Math.round(s.width)} mm / ${s.opening}`).join('; ')}`,9);
   if(p.customGeometry){const g=p.customGeometry;text(`Geometrija u mm. ${customKindLabel(p.customKind)}. Širina rama: ${p.customFrameMm??70} mm. Otvaranje za tehničku proveru.`,9,true);for(let k=0;k<g.edges.length;k++){const e=g.edges[k],[a,b]=ends(g,e);text(`${k+1}. ${e.kind==='arc'?'Luk':'Linija'}: (${fmt(a.x)}; ${fmt(a.y)}) → (${fmt(b.x)}; ${fmt(b.y)}), dužina ${fmt(edgeLength(g,e))} mm`,8);if(e.kind==='arc'){const arc=edgeArc(g,e);text(`R ${fmt(arc.radius)} mm; centar (${fmt(arc.center.x)}; ${fmt(arc.center.y)}); kontrolna tačka (${fmt(e.via!.x)}; ${fmt(e.via!.y)})`,8);}}for(let k=0;k<g.bars.length;k++){const b=g.bars[k];text(`Prečka ${k+1}: (${fmt(b.a.x)}; ${fmt(b.a.y)}) → (${fmt(b.b.x)}; ${fmt(b.b.y)}) mm`,8);}}
   if(p.notes)text('Napomena: '+p.notes);if(p.access)text('Pristup i uslovi: '+p.access);
   text(`Montaža: ${p.installation?'DA':'NE'}  |  Demontaža: ${p.removal?'DA':'NE'}`);
   if(showPrices){text('Obračun po komadu:',8,true);for(const line of price.lines)text(`${line.name}: ${line.basis} = ${euro(line.amount)}`,8);
   if(p.manualPrice!==null)text(`Ručna korekcija: ${unitEuro(price.unit)} / kom (umesto ${unitEuro(price.calculated)})`,8,true);}
   for(let k=0;k<p.photos.length;k++){const src=p.photos[k];ensure(76);text(`Fotografija ${k+1}${src.startsWith('/assets')?' - demonstraciona ilustracija objekta':''}`,8);const img=await loadImage(src),ratio=Math.min(172/img.naturalWidth,65/img.naturalHeight);const cv=document.createElement('canvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;cv.getContext('2d')!.drawImage(img,0,0);const height=img.naturalHeight*ratio;doc.addImage(cv.toDataURL('image/jpeg',.8),'JPEG',16,y, img.naturalWidth*ratio,height);y+=height+7;}
  }
  rule();
 }
 if(showPrices){ensure(88);if(c.hasUnpriced)text(jobReviewLabel(job,c)+'. Zbir obuhvata stavke sa izračunatom cenom.',10,true);text(c.hasUnpriced?'Zbir poznatih stavki':'Okvirna cena',15,true);text(`Elementi sa odabranom opremom i radovima: ${euro(shown(c.elements))}`);if(job.extraCost||job.extraWork)text(`Dodatni radovi: ${job.extraWork||'-'} - ${euro(shown(job.extraCost))}`);if(c.manual)text(kind==='kupac'?'Ručna ukupna cena (konačan iznos).':'Ručna ukupna cena (konačan iznos); popust i uvećanje se ne primenjuju.',9,true);else {text(`Popust ${job.discountMode==='amount'?'':job.discount+'%'}: -${euro(job.discountMode==='amount'?c.discount:shown(c.discount))}`);if(c.surcharge&&kind!=='kupac')text(`Uvećanje: ${euro(c.surcharge)}`);}text(`Osnovica: ${euro(c.net)}`);if(taxSettings.vatMode!=='none')text(`PDV ${taxSettings.vat}%${taxSettings.vatMode==='inclusive'?' (uključen)':''}: ${euro(c.tax)}`);text(`${c.hasUnpriced?'Nepotpun zbir poznatih stavki':'Ukupan okvirni iznos'}: ${euro(c.total)}`,13,true);y+=4;}
 if(!showPrices&&job.extraWork)text('Dodatni radovi: '+job.extraWork);
 if(job.notes)text('Napomena za posao: '+job.notes);
 if(kind==='kupac'){text(`Važenje ponude: ${job.validity}`);text(`Rok isporuke: ${job.delivery}`);text(`Plaćanje: ${job.payment}`);}else{text('Status: ZA DALJU TEHNIČKU PROVERU',10,true);text(`Evidentirani status posla: ${job.status}`);text('Potrebno je potvrditi završne mere, profile, raspored krila i uslove proizvodnje i montaže.');}
 y+=3;text('DEMONSTRACIONI DOKUMENT. '+(showPrices?'Cene nisu zvanične cene firme. Ovo je okvirna procena, a ne proizvodna kalkulacija. ':'')+'Crteži služe za terensku specifikaciju i nisu proizvodno verifikovani.',8);
 const pageCount=doc.getNumberOfPages();for(let n=1;n<=pageCount;n++){doc.setPage(n);doc.setFont('Arial','normal');doc.setFontSize(7);doc.setTextColor('#889096');doc.text(`ALU TIM 012  |  ${job.id}  |  Demonstracioni dokument`,16,288);doc.text(`${n} / ${pageCount}`,194,288,{align:'right'});}
 return new File([doc.output('blob')],`${job.id}-${kind==='kupac'?'ponuda':'specifikacija'}.pdf`,{type:'application/pdf'});
}
export function downloadFile(file:File){const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
