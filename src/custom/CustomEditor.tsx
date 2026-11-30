import { ElementPriceInput } from '../components/ElementPriceInput';
import { DoorBottomControls } from '../components/DoorBottomControls';
import { supportsDoorBottom } from '../door-bottom';
import { NumberInput } from '../components/NumberInput';
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, Circle, Expand, Hand, Minus, MousePointer2, MoveUpRight, Plus, Redo2, Save, Settings2, Spline, LockKeyhole, UnlockKeyhole, Trash2, Undo2, X } from 'lucide-react';
import { canEditPrices, useStore, workspaceDraft, withPositionPrice } from '../store';
import { useOfflineWork } from '../team-session';
import { TeamHeaderLinks } from '../components/TeamHeaderLinks';
import { makeFieldPosition } from '../field-types';
import { findCatalogModel } from '../catalog-models';
import { customKindLabel, customInfillOf, type CustomKind, type Position } from '../models';
import { Field, Logo } from '../components/UI';
import { PositionOptions } from '../components/PositionOptions';
import { PositionEquipment } from '../components/PositionEquipment';
import { ViewOpeningControl } from '../components/ViewOpeningControl';
import { ElementNameField } from '../components/ElementName';
import { MissingJob } from '../pages-editor';
import { euro, manualBaseForUnit, positionCostInJob, validatePosition } from '../services/calculation';
import { GeometryArtwork, CustomDrawing } from './CustomDrawing';
import { shutterExtent } from '../components/ShutterArtwork';
import { openingBoxHeight, shutterOf } from '../shutters';
import { arcThrough, bounds, distance, edgeArc, edgeLength, emptyGeometry, ends, fmt, isClosed, presetGeometry, projectEdge, projectLine, canRestoreRectangle, hasLinkedArch, isArchSide, isArchWidth, resizeArchSide, resizeArchWidth, resizeRectangle, resizeLine, resizeRadius, alignLine, toggleEdgeLock, toggleAxisLock, constrainLockedPoint, solveLockedGeometry, moveArcControl, validBar, validateGeometry, type Geometry, type Point, type Shape } from './geometry';
import { hingeLabel, openingRegions, regionContains } from './openings';
import { WindowLayoutDialog } from './WindowLayoutDialog';
import { ElementCutList } from './ElementCutList';
type Tool='opening'|'line'|'arc'|'select'|'pan'|'bar';
type Camera={x:number;y:number;w:number;h:number};
type Gesture={kind:'opening'|'draw'|'node'|'edge'|'control'|'pan'|'bar';start:Point;client:Point;base:Geometry;id?:string;camera:Camera;moved:boolean};
const shapes:[Exclude<Shape,'free'>,string][]=[['rectangle','Pravougaoni prozor'],['triangle','Trouglasti prozor'],['trapezoid','Trapezni prozor'],['arch','Polukružni prozor'],['circle','Okrugli prozor'],['polygon','Višougaoni prozor']];
const newId=()=>crypto.randomUUID();
const clone=<T,>(v:T):T=>structuredClone(v);
const portraitQuery='(orientation: portrait)';
export function CustomEditor(){
 const editPrices=useStore(canEditPrices);
 const {id,positionId}=useParams(),location=useLocation(),navigate=useNavigate(),{jobs,settings,updateJob}=useStore(),job=jobs.find(j=>j.id===id),original=job?.positions.find(p=>p.id===positionId);
 const model=findCatalogModel(new URLSearchParams(location.search).get('model'));
 const {offline}=useOfflineWork();
 const draft=workspaceDraft(`alu-custom-draft-v1:${id}:${positionId||(model?`model:${model.id}`:'new')}`,offline);
 const [p,setP]=useState<Position>(()=>(job&&draft.read())||(original?clone(original):{...makeFieldPosition('nacrtaj',undefined,model?.id),...settings.elementDefaults}));
 const previewRef=useRef<Geometry|null>(null);
 const ref=useRef(p),svg=useRef<SVGSVGElement>(null),gesture=useRef<Gesture|null>(null),pointers=useRef(new Map<number,Point>()),pinch=useRef<{distance:number;camera:Camera;world:Point}|null>(null);
 const [past,setPast]=useState<Position[]>([]),[future,setFuture]=useState<Position[]>([]),[preview,setPreview]=useState<Geometry|null>(null),[tool,setTool]=useState<Tool>(model?'select':'line'),[selected,setSelected]=useState<string|null>(null),[pendingArc,setPendingArc]=useState<{a:Point;b:Point}|null>(null),[rubber,setRubber]=useState<{a:Point;b:Point;via?:Point}|null>(null);
 const [camera,setCamera]=useState<Camera>({x:-400,y:-400,w:3200,h:2400}),[unit,setUnit]=useState(5),[message,setMessage]=useState(location.state?.customSaved?'Element je sačuvan u poslu.':''),[error,setError]=useState(''),[options,setOptions]=useState(false),[full,setFull]=useState(false),[length,setLength]=useState(''),[fixed,setFixed]=useState<'from'|'to'>('from'),[presetW,setPresetW]=useState(model||original?Math.round(p.width):2400),[presetH,setPresetH]=useState(model||original?Math.round(p.height):1600),[storageError,setStorageError]=useState(false);
 const [shapeMenu,setShapeMenu]=useState<boolean|null>(null);
 const [portrait,setPortrait]=useState(()=>window.matchMedia(portraitQuery).matches);
 const shapePanelId=useId();
 const g=p.customGeometry||emptyGeometry(),shown=preview||g,edge=g.edges.find(e=>e.id===selected),closed=isClosed(g),errors=validatePosition(p);
 const shapesExpanded=shapeMenu??(portrait&&!g.edges.length);
 const shutter=closed?shutterOf(p):undefined,boxInHeight=closed?openingBoxHeight(p):0;
 const [layoutOpen,setLayoutOpen]=useState(false);
 const [openingRegion,setOpeningRegion]=useState('');
 const regions=useMemo(()=>p.customGeometry?openingRegions(p.customGeometry):[],[p.customGeometry]);
 const canDivide=closed&&!validateGeometry(g).length;
 const currentRegion=regions.find(region=>region.id===openingRegion) ?? (regions.length===1?regions[0]:undefined);
 const currentMark=g.openings?.find(mark=>mark.region===currentRegion?.id);
 const currentOpening=currentMark?.tilt?(currentMark.side==='left'?'tiltLeft':'tiltRight'):currentMark?.side??'fixed';
 const price=job&&!errors.length&&settings.showPrices!==false?positionCostInJob(job,editPrices?p:withPositionPrice(p,original),settings):null;
 function setOpening(value:string){
  if(!currentRegion)return;
  const openings=(g.openings??[]).filter(mark=>mark.region!==currentRegion.id);
  const region=currentRegion.id;
  if(value==='tiltLeft'||value==='tiltRight')openings.push({region,side:value==='tiltLeft'?'left':'right',tilt:true});
  if(value==='left'||value==='right'||value==='bottom')openings.push({region,side:value});
  commit({...p,customGeometry:{...g,openings}});
 }
 const persist=(next:Position)=>{ref.current=next;setP(next);try{draft.write(next);setStorageError(false);}catch{setStorageError(true);}};
 function commit(next:Position){const previous=clone(ref.current);setPast(v=>[...v.slice(-79),previous]);setFuture([]);persist(next);setError('');setMessage('');}
 function geometry(next:Geometry){
  const b=bounds(next), marks=next.openings??[];
  const ids=marks.length?new Set(openingRegions(next).map(region=>region.id)):null;
  const openings=marks.filter(mark=>ids?.has(mark.region));
  commit({...ref.current,customGeometry:{...next,openings},width:b.width,height:b.height,segments:[{width:b.width,opening:'Fiksno'}]});
  if(openings.length<marks.length)setMessage('Oblik krila je promenjen. Ponovo označite otvaranje za promenjena polja.');
 }
 function patch(value:Partial<Position>){commit({...ref.current,...value,segments:[{width:ref.current.width,opening:'Fiksno'}]});}
 function fit(next:Geometry=g){
  const rect=svg.current?.getBoundingClientRect();if(!rect)return;
  const config=isClosed(next)?shutterOf(ref.current):undefined,b=shutterExtent(bounds(next),config);
  const horizontalMargin=config?Math.min(180,rect.width*.38):Math.min(100,rect.width*.25);
  const scale=Math.min(Math.max(80,rect.width-horizontalMargin)/Math.max(200,b.width),Math.max(80,rect.height-Math.min(90,rect.height*.32))/Math.max(200,b.height));
  const w=rect.width/scale,h=rect.height/scale;setCamera({x:b.x+b.width/2-w/2,y:b.y+b.height/2-h/2,w,h});
 }
 useEffect(()=>{if(!offline)try{draft.write(ref.current);}catch{setStorageError(true);}},[]);
 useEffect(()=>{
  const media=window.matchMedia(portraitQuery);
  const update=()=>setPortrait(media.matches);
  media.addEventListener('change',update);
  update();
  return()=>media.removeEventListener('change',update);
 },[]);
 useEffect(()=>{const el=svg.current;if(!el)return;const observer=new ResizeObserver(()=>{const r=el.getBoundingClientRect();if(r.width&&r.height)setCamera(c=>({...c,y:c.y+c.h/2-c.w*r.height/r.width/2,h:c.w*r.height/r.width}));});observer.observe(el);fit();return()=>observer.disconnect();},[full]);
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{if(e.ctrlKey){e.preventDefault();zoom(e.deltaY>0?1.1:.9);}};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[full]);
 useEffect(()=>{if(!svg.current)return;const m=svg.current.getScreenCTM();if(m)setUnit(1/m.a);},[camera,full]);
 useEffect(()=>{if(!edge){setLength('');return;}try{setLength(fmt(edge.kind==='line'?edgeLength(g,edge):edgeArc(g,edge).radius));}catch{setLength('');}},[selected,p.customGeometry]);
 useEffect(()=>{if(g.preset!=='free'){setPresetW(Math.round(p.width));setPresetH(Math.round(p.height));}},[g.preset,p.width,p.height]);
 if(!job||positionId&&!original)return <MissingJob/>;
 function world(client:Point):Point{const m=svg.current?.getScreenCTM();if(!m)return client;const q=new DOMPoint(client.x,client.y).matrixTransform(m.inverse());return{x:q.x,y:q.y};}
 function snap(q:Point,base:Geometry,ignore?:string){const near=base.points.filter(v=>v.id!==ignore).sort((a,b)=>distance(q,a)-distance(q,b))[0];return near&&distance(q,near)<=18*unit?{x:near.x,y:near.y,id:near.id}:{...q,id:undefined};}
 function boundary(q:Point,base:Geometry){const ps=[...base.edges.map(e=>projectEdge(base,e,q)),...base.bars.map(b=>projectLine(q,b.a,b.b))];ps.sort((a,b)=>distance(q,a)-distance(q,b));if(!ps[0]||distance(ps[0],q)>25*unit)throw Error('Dodirnite konturu ili postojeću prečku.');return ps[0];}
 function addEdge(a:Point,b:Point,via?:Point){const next=clone(ref.current.customGeometry!),tail=next.edges.at(-1);if(isClosed(next))throw Error('Kontura je zatvorena. Koristite čvorove za izmenu ili počnite novi oblik.');let start=snap(a,next);if(tail){const endpoint=next.points.find(v=>v.id===tail.to)!;if(distance(a,endpoint)>25*unit)throw Error('Nastavite od poslednjeg čvora. Za novi oblik prvo obrišite konturu.');start={...endpoint};}const finish=snap(b,next);if(distance(start,finish)<1)throw Error('Linija mora imati dva različita kraja.');const from=start.id||newId(),to=finish.id||newId();if(!start.id)next.points.push({id:from,x:start.x,y:start.y});if(!finish.id)next.points.push({id:to,x:finish.x,y:finish.y});if(via)arcThrough(start,finish,via);next.edges.push({id:newId(),from,to,kind:via?'arc':'line',...(via?{via}:{})});next.preset='free';geometry(next);setSelected(null);if(isClosed(next)){const err=validateGeometry(next);if(err.length)setError(err[0]);else{setTool('select');setMessage('Oblik je zatvoren. Možete dodati prečke ili element u posao.');}}}
 function chooseTool(next:Tool){setTool(next);setPendingArc(null);setRubber(null);previewRef.current=null;setPreview(null);gesture.current=null;setError('');}
 function selectDimension(id:string){
  setSelected(id);
  setFixed(hasLinkedArch(g)&&id==='e0'?'to':'from');
 }
 function pointerDown(e:ReactPointerEvent<SVGSVGElement>){if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const client={x:e.clientX,y:e.clientY};pointers.current.set(e.pointerId,client);if(pointers.current.size===2){const[a,b]=[...pointers.current.values()];pinch.current={distance:distance(a,b),camera,world:world({x:(a.x+b.x)/2,y:(a.y+b.y)/2})};gesture.current=null;previewRef.current=null;setPreview(null);setRubber(null);return;}if(pointers.current.size>1)return;
  if(tool==='opening'){
   gesture.current={kind:'opening',start:world(client),client,base:g,camera,moved:false};
   return;
  }
  const q=world(client),target=e.target as SVGElement,label=target.closest('[data-dimension]')?.getAttribute('data-dimension'),node=target.getAttribute('data-node'),line=target.getAttribute('data-edge'),control=target.getAttribute('data-control'),bar=target.getAttribute('data-bar');if(label&&tool!=='bar'){selectDimension(label);setTool('select');gesture.current=null;return;}if(control){setSelected(control);setTool('select');setMessage('Žuti čvor: povucite ka tetivi ili od nje da promenite radijus.');}if(line)selectDimension(line);if(bar){setSelected(bar);setMessage('Prečka je odabrana. Dugme „Obriši izabrano“ je uklanja.');}
  let kind:Gesture['kind']=tool==='pan'?'pan':tool==='select'?(node?'node':control?'control':line?'edge':'pan'):tool==='bar'?'bar':'draw';
  if(tool==='line'&&closed||tool==='arc'&&closed){if(node||control){kind=node?'node':'control';setTool('select');}else{setTool('select');return;}}
  gesture.current={kind,start:q,client,base:clone(g),camera,id:node||control||line||undefined,moved:false};if(kind==='draw'){if(pendingArc)setRubber({...pendingArc,via:q});else setRubber({a:snap(q,g),b:q});}
 }
 function pointerMove(e:ReactPointerEvent<SVGSVGElement>){if(!pointers.current.has(e.pointerId))return;e.preventDefault();pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size>=2&&pinch.current){const[a,b]=[...pointers.current.values()],base=pinch.current,rect=svg.current!.getBoundingClientRect(),factor=Math.max(.2,Math.min(5,distance(a,b)/Math.max(1,base.distance))),w=base.camera.w/factor,h=base.camera.h/factor;setCamera({x:base.world.x-w*((a.x+b.x)/2-rect.left)/rect.width,y:base.world.y-h*((a.y+b.y)/2-rect.top)/rect.height,w,h});return;}
  const t=gesture.current;if(!t)return;const q=world({x:e.clientX,y:e.clientY});if(distance(t.client,{x:e.clientX,y:e.clientY})>4)t.moved=true;if(t.kind==='pan'){const rect=svg.current!.getBoundingClientRect();setCamera({...t.camera,x:t.camera.x-(e.clientX-t.client.x)*t.camera.w/rect.width,y:t.camera.y-(e.clientY-t.client.y)*t.camera.h/rect.height});return;}
  if(t.kind==='opening')return;
  if(t.kind==='draw'){setRubber(pendingArc?{...pendingArc,via:q}:{a:snap(t.start,t.base),b:snap(q,t.base)});return;}if(t.kind==='bar'){setRubber({a:t.start,b:q});return;}if(!t.moved)return;let next=clone(t.base);next.preset='free';if(t.kind==='node'){const v=next.points.find(v=>v.id===t.id)!;const moved=constrainLockedPoint(t.base,t.id!,snap(q,next,t.id));v.x=moved.x;v.y=moved.y;}if(t.kind==='control')try{next=moveArcControl(t.base,t.id!,q);}catch(err){previewRef.current=null;setPreview(null);setError((err as Error).message);return;}if(t.kind==='edge'){const line=next.edges.find(e=>e.id===t.id)!,[a,b]=ends(next,line),dx=q.x-t.start.x,dy=q.y-t.start.y;Object.assign(a,constrainLockedPoint(t.base,a.id,{x:a.x+dx,y:a.y+dy}));Object.assign(b,constrainLockedPoint(t.base,b.id,{x:b.x+dx,y:b.y+dy}));if(line.via){line.via.x+=dx;line.via.y+=dy;}}try{const pins=t.kind==='node'?[t.id!]:t.kind==='edge'?(()=>{const e=next.edges.find(e=>e.id===t.id)!;return[e.from,e.to];})():[];next=solveLockedGeometry(t.base,next,pins);if(next.points.every((point,i)=>distance(point,t.base.points[i])<1e-8)&&next.edges.every((edge,i)=>!edge.via||t.base.edges[i].via&&distance(edge.via,t.base.edges[i].via!)<1e-8)){previewRef.current=null;setPreview(null);setError('');return;}const errs=validateGeometry(next,isClosed(t.base));if(errs.length)throw Error(errs[0]);previewRef.current=next;setPreview(next);setError('');if(t.kind==='control'){const e=next.edges.find(e=>e.id===t.id)!;setLength(fmt(edgeArc(next,e).radius));}}catch(err){previewRef.current=null;setPreview(null);setError((err as Error).message);}
 }
 function pointerUp(e:ReactPointerEvent<SVGSVGElement>){if(!pointers.current.has(e.pointerId))return;const t=gesture.current;pointers.current.delete(e.pointerId);if(pinch.current){if(pointers.current.size===0)pinch.current=null;gesture.current=null;return;}gesture.current=null;try{if(!t)return;const q=world({x:e.clientX,y:e.clientY});if(t.kind==='node'&&!t.moved&&edge?.kind==='line'&&(t.id===edge.from||t.id===edge.to)){
  setFixed(t.id===edge.from?'to':'from');
 }else if(t.kind==='opening'&&!t.moved){
  const region=regions.find(region=>regionContains(region,q));
  if(region){setOpeningRegion(region.id);setError('');}
  else setError('Dodirnite unutrašnjost polja koje se otvara.');
 }else if(t.kind==='draw'){if(pendingArc){addEdge(pendingArc.a,pendingArc.b,q);setPendingArc(null);}else if(t.moved){if(tool==='arc'){setPendingArc({a:snap(t.start,g),b:snap(q,g)});setMessage('Dodirnite ili povucite kontrolnu tačku da odredite zakrivljenost luka.');}else addEdge(t.start,q);}}else if(t.kind==='bar'&&t.moved){const next=clone(g),bar={id:newId(),a:boundary(t.start,g),b:boundary(q,g)};if(!validBar(next,bar))throw Error('Prečka mora ostati unutar zatvorenog oblika i spajati konturu ili postojeće prečke.');next.bars.push(bar);geometry(next);setSelected(bar.id);}else if(t.moved&&previewRef.current&&['node','edge','control'].includes(t.kind)){let next=previewRef.current;if(t.kind==='node'){const v=next.points.find(p=>p.id===t.id)!,near=snap(v,next,t.id);if(near.id){next=clone(next);next.edges=next.edges.map(e=>({...e,from:e.from===t.id?near.id!:e.from,to:e.to===t.id?near.id!:e.to}));next.points=next.points.filter(p=>p.id!==t.id);}}next=solveLockedGeometry(t.base,next,t.kind==='node'?[t.id!]:[]);const errs=validateGeometry(next,isClosed(t.base));if(errs.length)throw Error(errs[0]);geometry(next);}}catch(err){setError((err as Error).message);}finally{previewRef.current=null;setPreview(null);setRubber(null);}}
 function cancel(e:ReactPointerEvent<SVGSVGElement>){pointers.current.delete(e.pointerId);gesture.current=null;pinch.current=null;previewRef.current=null;setPreview(null);setRubber(null);}
 function history(redo=false){const list=redo?future:past;if(!list.length)return;const next=list.at(-1)!;if(redo){setFuture(list.slice(0,-1));setPast(v=>[...v,clone(p)]);}else{setPast(list.slice(0,-1));setFuture(v=>[...v,clone(p)]);}persist(clone(next));setSelected(null);setPendingArc(null);previewRef.current=null;setPreview(null);setRubber(null);setError('');setMessage('');}
 function remove(last=false){const next=clone(g);if(!last&&next.bars.some(b=>b.id===selected)){next.bars=next.bars.filter(b=>b.id!==selected);}else{const idx=last?next.edges.length-1:next.edges.findIndex(e=>e.id===selected);if(idx<0)return;if(next.edges[idx].locked||next.edges[idx].axisLock){setError('Otključajte liniju pre brisanja.');return;}next.edges.splice(idx,1);next.points=next.points.filter(v=>next.edges.some(e=>e.from===v.id||e.to===v.id));next.bars=[];next.preset='free';}geometry(next);setSelected(null);setPendingArc(null);}
 function finish(){try{if(!isClosed(g)&&g.edges.length>=1){const next=clone(g),first=next.edges[0].from,last=next.edges.at(-1)!.to;next.edges.push({id:newId(),kind:'line',from:last,to:first});const errs=validateGeometry(next);if(errs.length)throw Error(errs[0]);geometry(next);}else{const errs=validateGeometry(g);if(errs.length)throw Error(errs[0]);}chooseTool('select');setMessage('Oblik je zatvoren. Ram prati konturu; izvedba zahteva tehničku proveru.');}catch(err){setError((err as Error).message);}}
 function useShape(shape:Exclude<Shape,'free'>){try{if(g.edges.some(e=>e.locked||e.axisLock))throw Error('Otključajte linije pre promene početnog oblika.');const next=presetGeometry(shape,presetW,shape==='circle'?presetW:presetH);const b=bounds(next);commit({...ref.current,name:ref.current.customKind==='door'?'Vrata po meri':ref.current.customKind==='other'?'Element po meri':shapes.find(s=>s[0]===shape)![1],customGeometry:next,width:b.width,height:b.height,segments:[{width:b.width,opening:'Fiksno'}]});setSelected(null);setPendingArc(null);setRubber(null);setTool('select');setShapeMenu(false);fit(next);}catch(err){setError((err as Error).message);}}
 function applyPresetMeasures(){
  try{
   if(g.preset==='free'&&!hasLinkedArch(g))return;
   if(g.edges.some(e=>e.locked||e.axisLock))throw Error('Otključajte linije pre promene ukupnih mera.');
   if([presetW,presetH].some(value=>value<200||value>20000))throw Error('Mere moraju biti između 200 i 20000 mm.');
   let next:Geometry;
   if(g.preset==='rectangle'){
    const wider=resizeRectangle(g,g.edges[0].id,presetW);
    next=resizeRectangle(wider,wider.edges[3].id,presetH,'to');
   }else if(hasLinkedArch(g)){
    next=resizeArchWidth(g,g.edges.at(-1)!.id,presetW,'to');
    if(next.edges.length===4){
     const sideLength=edgeLength(next,next.edges[0]);
     const rise=bounds(next).height-sideLength;
     const straightSide=presetH-rise;
     if(straightSide<-.001)throw Error('Visina ne može biti manja od visine luka. Kod polukruga to je polovina širine.');
     if(straightSide>.001)next=resizeArchSide(next,next.edges[0].id,straightSide,'to');
     else{
      if(next.bars.length)throw Error('Uklonite prečke pre prelaska na oblik bez uspravnih stranica.');
      const arc=next.edges[1],[left,right]=ends(next,arc),mark=next.openings?.[0];
      next={...next,points:[left,right],edges:[arc,{...next.edges[3],from:right.id,to:left.id}],openings:[]};
      const region=mark&&openingRegions(next)[0];
      if(mark&&region)next.openings=[{...mark,region:region.id}];
     }
    }
   }else{
    next=clone(g);
    const b=bounds(g),scaleX=presetW/b.width,scaleY=g.preset==='circle'?scaleX:presetH/b.height;
    const points=[...next.points,...next.edges.flatMap(edge=>edge.via?[edge.via]:[]),...next.bars.flatMap(bar=>[bar.a,bar.b])];
    for(const point of points){point.x=b.x+(point.x-b.x)*scaleX;point.y=b.y+(point.y-b.y)*scaleY;}
   }
   const errors=validateGeometry(next);
   if(errors.length)throw Error(errors[0]);
   geometry(next);
   fit(next);
  }catch(err){setError((err as Error).message);}
 }
 function setMeasure(){try{if(!edge)return;if(!Number.isInteger(Number(length)))throw Error('Unesite ceo broj milimetara.');const next=edge.kind==='line'?resizeLine(g,edge.id,Number(length),fixed):resizeRadius(g,edge.id,Number(length));geometry(next);if(next.preset==='rectangle'||next.preset==='arch')fit(next);}catch(err){setError((err as Error).message);}}
 function alignSelected(axis:'horizontal'|'vertical'){try{if(!edge)return;geometry(alignLine(g,edge.id,axis,fixed));setMessage(axis==='horizontal'?'Linija je tačno vodoravna.':'Linija je tačno uspravna.');}catch(err){setError((err as Error).message);}}
 function save(exit:boolean){
  const errs=validatePosition(ref.current);
  if(errs.length){setError(errs[0]);return;}
  const current=useStore.getState().jobs.find(j=>j.id===job!.id);
  if(!current)return;
  const positions=current.positions.some(v=>v.id===p.id)?current.positions.map(v=>v.id===p.id?clone(p):v):[...current.positions,clone(p)];
  const saved=draft.commit(()=>updateJob(job!.id,{positions}),!exit&&!!positionId);
  if(!saved){setError('Element nije sačuvan. Proverite prostor na uređaju i pokušajte ponovo.');return;}
  setMessage('Element je sačuvan u poslu.');
  if(exit)navigate(`/posao/${job!.id}`);
  else if(!positionId)navigate(`/posao/${job!.id}/element/${p.id}`,{replace:true,state:{customSaved:saved}});
 }
 function zoom(factor:number){setCamera(c=>{const w=Math.max(400,Math.min(100000,c.w*factor)),h=w*c.h/c.w;return{x:c.x+(c.w-w)/2,y:c.y+(c.h-h)/2,w,h};});}
 const profiles=p.material==='PVC'?['PVC 70 mm','PVC 76 mm','PVC 82 mm']:['ALU termo profil','ALU hladni profil'];if(p.profile&&!profiles.includes(p.profile))profiles.push(p.profile);
 let rubberPath='';if(rubber){if(rubber.via)try{const a=arcThrough(rubber.a,rubber.b,rubber.via);rubberPath=`M${rubber.a.x} ${rubber.a.y}A${a.radius} ${a.radius} 0 ${Math.abs(a.delta)>Math.PI?1:0} ${a.delta>0?1:0} ${rubber.b.x} ${rubber.b.y}`;}catch{rubberPath=`M${rubber.a.x} ${rubber.a.y}L${rubber.b.x} ${rubber.b.y}`;}else rubberPath=`M${rubber.a.x} ${rubber.a.y}L${rubber.b.x} ${rubber.b.y}`;}
 return <div className={`custom-page ${full?'custom-fullscreen':''}`}>
  <header className="custom-header"><Link className="field-back" aria-label="Nazad" to={model?(location.state?.catalogReturn??`/posao/${job.id}/modeli`):`/posao/${job.id}`}><ArrowLeft/></Link><div><h1>{model?p.name:'Nacrtaj element'}</h1><p>{job.customer.name} · Ručni crtež u milimetrima</p></div><div className="custom-header-actions"><button aria-label="Undo" title="Poništi" disabled={!past.length} onClick={()=>history()}><Undo2/></button><button aria-label="Redo" title="Ponovi" disabled={!future.length} onClick={()=>history(true)}><Redo2/></button><button className="custom-clear" disabled={!g.edges.length} onClick={()=>{geometry(emptyGeometry());setSelected(null);setPendingArc(null);setRubber(null);chooseTool('line');}}><Trash2/><span>Obriši sve</span></button><button className="custom-save" aria-label="Sačuvaj" disabled={!!errors.length} onClick={()=>save(false)}><Save/><span>Sačuvaj</span></button><button className="field-button field-button-yellow custom-header-add" disabled={!!errors.length} onClick={()=>save(true)}><Check/>{job.positions.some(v=>v.id===p.id)?'Sačuvaj u poslu':'Dodaj u posao'}</button></div><Link to="/" className="custom-brand" aria-label="ALU TIM 012 — Početna"><Logo/></Link><TeamHeaderLinks/></header>
  <main className="custom-workspace">
   <nav className="custom-tools" aria-label="Alati za crtanje">{([['line','Linija',MoveUpRight],['arc','Luk',Spline],['select','Izaberi / Pomeri',MousePointer2],['pan','Pomeri platno',Hand],['bar','Dodaj prečku',Plus]] as const).map(([value,label,Icon])=><button key={value} aria-pressed={tool===value} disabled={value==='bar'&&!!validateGeometry(g).length} onClick={()=>chooseTool(value)}><Icon/><span>{label}</span></button>)}<button disabled={!g.edges.length} onClick={()=>remove(true)}><Undo2/><span>Obriši poslednju</span></button><button disabled={!selected} onClick={()=>remove()}><Trash2/><span>Obriši izabrano</span></button><button className="custom-finish" onClick={finish}><Check/><span>Završi oblik</span></button></nav>
   <div className="custom-canvas-stack"><section className="custom-canvas-region" aria-label="Radna površina">
    <div className="custom-canvas-status"><span>{pendingArc?'Luk: odredite zakrivljenost':tool==='line'?'Povucite od početka do kraja linije':tool==='arc'?'Luk: povucite od početka do kraja':tool==='bar'?'Povucite prečku između dve tačke konture':tool==='opening'?'Dodirnite polje koje se otvara':tool==='pan'?'Povucite platno; dva prsta za zum':'Dodirnite liniju ili meru; povucite čvor za izmenu'}</span><button className="custom-opening-tool" disabled={!canDivide} onClick={()=>setLayoutOpen(true)}>Podeli prozor</button><button className="custom-opening-tool" aria-pressed={tool==='opening'} disabled={!regions.length||!canDivide} onClick={()=>{setSelected(null);chooseTool(tool==='opening'?'select':'opening');}}>Označi otvaranje</button><button aria-label={full?'Zatvori fullscreen':'Fullscreen crtanje'} onClick={()=>setFull(!full)}>{full?<X/>:<Expand/>}</button></div>
    {tool==='opening'&&<div className="custom-opening-controls">
     {regions.length>1&&<label>Polje <select aria-label="Polje za otvaranje" value={currentRegion?.id??''} onChange={e=>setOpeningRegion(e.target.value)}>
      <option value="" disabled>Izaberite polje</option>
      {regions.map((region,index)=><option key={region.id} value={region.id}>Polje {index+1}</option>)}
     </select></label>}
     <label>Otvaranje <select aria-label="Strana otvaranja" disabled={!currentRegion} value={currentOpening} onChange={e=>setOpening(e.target.value)}>
      <option value="fixed">Fiksno</option>
      <option value="left">{hingeLabel('left')}</option>
      <option value="right">{hingeLabel('right')}</option>
      <option value="tiltLeft">Šarke levo + kip</option>
      <option value="tiltRight">Šarke desno + kip</option>
      <option value="bottom">Kip / otklop</option>
     </select></label>
     <small>Pogled kao na crtežu. Polja bez oznake ostaju fiksna.</small>
    </div>}
    <svg ref={svg} className={`custom-canvas tool-${tool}`} viewBox={`${camera.x} ${camera.y} ${camera.w} ${camera.h}`} aria-label="Platno za crtanje u milimetrima" role="img" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={cancel}>
     <defs><pattern id="custom-grid-small" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#eaf0f6" strokeWidth="1" vectorEffect="non-scaling-stroke"/></pattern><pattern id="custom-grid" width="500" height="500" patternUnits="userSpaceOnUse"><rect width="500" height="500" fill="url(#custom-grid-small)"/><path d="M500 0H0V500" fill="none" stroke="#d7e1ec" strokeWidth="1" vectorEffect="non-scaling-stroke"/></pattern></defs><rect x={camera.x} y={camera.y} width={camera.w} height={camera.h} fill="url(#custom-grid)"/>
     <GeometryArtwork geometry={shown} doorBottom={supportsDoorBottom({...p,customGeometry:shown})?p.doorBottom:undefined} regions={shown===g?regions:undefined} activeOpeningRegion={tool==='opening'?currentRegion?.id:undefined} frameMm={p.customFrameMm??70} frameColor={p.color} infill={customInfillOf(p)} selected={selected} unit={unit} viewport={{x:camera.x,y:camera.y,width:camera.w,height:camera.h}} editable shutter={shutter} measureEnds={edge?.kind==='line'?{moving:fixed==='from'?edge.to:edge.from,fixed:edge[fixed]}:undefined} onDimensionSelect={id=>{selectDimension(id);setTool('select');}}/>
     {rubberPath&&<path d={rubberPath} stroke="#c4001b" strokeWidth="3" strokeDasharray="6 4" fill="none" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
    </svg>
    {!g.edges.length&&<div className="custom-empty-hint" aria-hidden="true"><MoveUpRight/><strong>Nacrtajte prvi potez</strong><span>ili izaberite početni oblik ispod</span></div>}
    <div className="custom-zoom"><button aria-label="Umanji nacrt" onClick={()=>zoom(1.25)}><Minus/></button><button onClick={()=>fit()} aria-label="Uklopi ceo nacrt">Uklopi</button><button aria-label="Uvećaj nacrt" onClick={()=>zoom(.8)}><Plus/></button><small>Mreža: 100 mm</small></div>
    {edge&&<div className="custom-dimension-editor"><div className="custom-dimension-title"><strong>{edge.kind==='arc'?'Radijus R (mm)':'Dužina (mm)'}</strong><button aria-label="Zatvori meru" onClick={()=>setSelected(null)}><X/></button></div><div><input aria-label={edge.kind==='arc'?'Radijus R (mm)':'Dužina (mm)'} type="number" inputMode="numeric" min="1" step="1" disabled={!!edge.locked} value={length} onChange={e=>setLength(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')setMeasure();}}/><button className="custom-apply" aria-label="Potvrdi meru" disabled={!!edge.locked} onClick={setMeasure}><Check/></button></div>{edge.kind==='line'?<label>Pomeri tačku<select aria-label="Pomeri tačku" value={fixed} onChange={e=>setFixed(e.target.value as 'from'|'to')}><option value="to">1 · Početak</option><option value="from">2 · Kraj</option></select></label>:<small>Krajnje tačke ostaju na mestu. Žuti čvor menja radijus: povucite ka tetivi ili od nje.</small>}{edge.kind==='line'&&<small>Dodirni tačku na crtežu. Plava miruje.</small>}{hasLinkedArch(g)&&isArchSide(g,edge.id)&&<small>Obe uspravne stranice dobijaju istu meru.</small>}{hasLinkedArch(g)&&isArchWidth(g,edge.id)&&<small>Menja se širina celog prozora. Visina uspravnih stranica ostaje ista.</small>}{g.preset==='free'&&!hasLinkedArch(g)&&(isArchSide(g,edge.id)||isArchWidth(g,edge.id))&&<button className="custom-lock-toggle" onClick={()=>{try{const resize=isArchWidth(g,edge.id)?resizeArchWidth:resizeArchSide;const next=resize(g,edge.id,Number(length),fixed);geometry(next);fit(next);}catch(err){setError((err as Error).message);}}}>Vrati simetričan luk</button>}{g.preset==='rectangle'&&<small>Suprotna stranica dobija istu meru. Uglovi ostaju pravi.</small>}{canRestoreRectangle(g)&&<button className="custom-lock-toggle" onClick={()=>{try{const next=resizeRectangle(g,edge.id,Number(length),fixed);geometry(next);fit(next);}catch(err){setError((err as Error).message);}}}>Vrati pravougaonik</button>}{edge.kind==='line'&&g.preset!=='rectangle'&&<div className="custom-alignment" role="group" aria-label="Poravnanje linije"><button disabled={edge.axisLock?.axis==='vertical'} onClick={()=>alignSelected('horizontal')}>Poravnaj vodoravno</button><button disabled={edge.axisLock?.axis==='horizontal'} onClick={()=>alignSelected('vertical')}>Poravnaj uspravno</button></div>}{edge.kind==='line'&&<><div className="custom-axis-locks" role="group" aria-label="Zaključavanje pravca">{([['horizontal','vodoravno'],['vertical','uspravno']] as const).map(([axis,label])=><button key={axis} className={`custom-lock-toggle ${edge.axisLock?.axis===axis?'is-locked':''}`} aria-label={`${edge.axisLock?.axis===axis?'Otključaj':'Zaključaj'} ${label}`} aria-pressed={edge.axisLock?.axis===axis} disabled={!!edge.axisLock&&edge.axisLock.axis!==axis} onClick={()=>{try{const next=toggleAxisLock(g,edge.id,axis,fixed);geometry(next);if(next.edges.find(e=>e.id===edge.id)?.axisLock)setMessage(axis==='horizontal'?'Vodoravni pravac je zaključan.':'Uspravni pravac je zaključan.');}catch(err){setError((err as Error).message);}}}>{edge.axisLock?.axis===axis?<LockKeyhole/>:<UnlockKeyhole/>}{edge.axisLock?.axis===axis?'Otključaj':'Zaključaj'} {label}</button>)}</div>{edge.axisLock&&<small>{edge.locked?'Mera i pravac su zaključani. Stranica ostaje na mestu.':<>Stranica ostaje na istoj {edge.axisLock.axis==='horizontal'?'vodoravnoj':'uspravnoj'} liniji. Za potpuno fiksiranje zaključajte i meru.</>}</small>}</>}<button className={`custom-lock-toggle ${edge.locked?'is-locked':''}`} aria-label={edge.locked?'Otključaj liniju':'Zaključaj liniju'} aria-pressed={!!edge.locked} onClick={()=>{try{geometry(toggleEdgeLock(g,edge.id));}catch(err){setError((err as Error).message);}}}>{edge.locked?<LockKeyhole/>:<UnlockKeyhole/>}{edge.locked?'Zaključano':'Zaključaj meru'}</button></div>}
   </section><ElementCutList position={preview?{...p,customGeometry:shown}:p} job={job}/></div>
   <aside className="custom-settings"><h2>Konfiguracija elementa</h2><ElementNameField position={p} onChange={patch} className="custom-element-name"/><div className="custom-fixed"><CustomDrawing geometry={g.edges.length?g:presetGeometry('triangle',600,500)} frameMm={p.customFrameMm??70} frameColor={p.color} infill={customInfillOf(p)} compact doorBottom={supportsDoorBottom(p)?p.doorBottom:undefined}/><div><strong>{customKindLabel(p.customKind)}</strong><small>Terenska skica — potrebna tehnička provera</small></div></div><Field label="Namena elementa"><select value={p.customKind??'window'} onChange={e=>{const kind=e.target.value as CustomKind;patch({customKind:kind,customInfill:kind==='door'?'panel':'glass',category:kind==='door'?'Vrata':'Prozori',name:['Prozor po meri','Vrata po meri','Element po meri','Nacrtan element',''].includes(p.name.trim())?(kind==='door'?'Vrata po meri':kind==='other'?'Element po meri':'Prozor po meri'):p.name});}}><option value="window">Prozor</option><option value="door">Vrata</option><option value="other">Drugi element</option></select></Field><Field label="Ispuna"><select value={customInfillOf(p)} onChange={e=>patch({customInfill:e.target.value as 'glass'|'panel'})}><option value="glass">Staklo</option><option value="panel">Puni panel</option></select></Field><Field label="Širina rama (mm)"><NumberInput inputMode="numeric" min="20" max="150" step="1" value={p.customFrameMm??70} onChange={e=>patch({customFrameMm:+e.target.value})}/></Field><p className="custom-frame-note">Mere označavaju spoljašnju ivicu rama. Otvaranje i okov potvrđuje kancelarija.</p><ViewOpeningControl position={p} onChange={patch}/><Field label="Materijal"><select value={p.material} onChange={e=>patch({material:e.target.value as 'PVC'|'ALU',profile:e.target.value==='PVC'?'PVC 70 mm':'ALU termo profil'})}><option>PVC</option><option>ALU</option></select></Field><Field label="Profil"><select value={p.profile||profiles[0]} onChange={e=>patch({profile:e.target.value})}>{profiles.map(v=><option key={v}>{v}</option>)}</select></Field>{customInfillOf(p)==='glass'&&<Field label="Staklo"><select value={p.glass} onChange={e=>patch({glass:e.target.value as Position['glass']})}>{['Dvoslojno','Troslojno','Sigurnosno'].map(v=><option key={v}>{v}</option>)}</select></Field>}<DoorBottomControls position={p} onChange={patch}/><PositionEquipment position={p} onChange={patch}/><button className="field-button field-button-light custom-options" onClick={()=>setOptions(true)}><Settings2/>Dodatne opcije</button>{settings.showPrices!==false&&editPrices&&<><Field label="Ručna okvirna cena po komadu (€)"><ElementPriceInput manualPrice={p.manualPrice} allocationUnit={price?.allocationUnit} automaticUnit={price?.calculated} toBase={job?finalUnit=>manualBaseForUnit(job,p,settings,finalUnit):undefined} onChange={manualPrice=>patch({manualPrice})}/></Field></>}<details className="custom-measures"><summary>Sve mere ({g.edges.length} stranica)</summary>{g.edges.map((e,i)=>{let value='Nevažeći luk';try{value=`${fmt(edgeLength(g,e))} mm${e.kind==='arc'?` · R ${fmt(edgeArc(g,e).radius)} mm`:''}`;}catch{}return <button key={e.id} onClick={()=>{selectDimension(e.id);setTool('select');}}>Stranica {i+1}<strong>{value}</strong></button>;})}</details></aside>
  </main>
  <div className="custom-size-info" aria-label="Ukupne mere"><span>Širina <strong>{g.edges.length?fmt(bounds(shown).width):'—'} mm</strong></span><span>{boxInHeight?'Visina rama':'Visina'} <strong>{g.edges.length?fmt(bounds(shown).height):'—'} mm</strong></span>{boxInHeight>0&&<span>Visina otvora <strong>{fmt(bounds(shown).height+boxInHeight)} mm</strong></span>}</div>
  {layoutOpen&&<WindowLayoutDialog geometry={g} onClose={()=>setLayoutOpen(false)} onApply={next=>{
   geometry(next);
   setSelected(null);
   setOpeningRegion('');
   setLayoutOpen(false);
   chooseTool('opening');
   setMessage('Raspored je napravljen. Označite krilo koje se otvara.');
  }}/>}
  <section className="custom-shapes">
   <button className="custom-shapes-toggle" type="button" onClick={()=>setShapeMenu(!shapesExpanded)} aria-expanded={shapesExpanded} aria-controls={shapePanelId}><Circle/><span>Početni oblici</span><ChevronDown/></button>
   <div className={`custom-shape-panel${shapesExpanded?' is-open':''}`} id={shapePanelId}>
    <div className="custom-shape-list">{shapes.map(([shape,label])=><button key={shape} aria-label={label} onClick={()=>useShape(shape)}><CustomDrawing geometry={presetGeometry(shape,600,shape==='arch'?600:500)} compact/><span>{label}</span></button>)}</div>
    <div className="custom-preset-measures"><Field label={g.preset==='circle'?'Prečnik (mm)':'Širina oblika (mm)'}><NumberInput inputMode="numeric" min="200" max="20000" value={presetW} onChange={e=>setPresetW(Math.round(+e.target.value))}/></Field>{g.preset!=='circle'&&<Field label="Visina oblika (mm)"><NumberInput inputMode="numeric" min="200" max="20000" disabled={g.preset==='arch'&&g.edges.length===2} value={presetH} onChange={e=>setPresetH(Math.round(+e.target.value))}/></Field>}<button className="field-button field-button-light" disabled={g.preset==='free'&&!hasLinkedArch(g)} onClick={applyPresetMeasures}>Primeni mere oblika</button></div>
   </div>
  </section>
  <div className="custom-feedback" aria-live="polite">{error||closed&&errors.length?<p role="alert">{error||errors[0]}</p>:message?<p role="status">{message}</p>:<span>{closed?(validateGeometry(g).length?'Proverite konturu.':'Zatvorena kontura · element sa ramom'):'Nacrt se čuva na ovom uređaju · kontura nije zatvorena'}</span>}{storageError&&<p role="alert">Nacrt ne može da se sačuva na uređaju. Sačuvajte element u poslu.</p>}</div>
  <footer className="custom-footer">{settings.showPrices!==false&&<div><span>{p.quantity} {p.quantity===1?'komad':'komada'} · okvirno</span><strong data-testid="custom-position-price">{price?euro(price.total):'—'}</strong></div>}<button className="field-button field-button-yellow" disabled={!!errors.length} onClick={()=>save(true)}><Check/>{job.positions.some(v=>v.id===p.id)?'Sačuvaj u poslu':'Dodaj u posao'}</button></footer>
  {options&&<PositionOptions position={p} allocationUnit={price?.allocationUnit} toBase={job?finalUnit=>manualBaseForUnit(job,p,settings,finalUnit):undefined} automaticUnit={price?.calculated} onChange={patch} onClose={()=>{setOptions(false);if(shutter)fit();}}/>}
 </div>;
}
