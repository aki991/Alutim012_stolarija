import { describe, expect, it } from 'vitest';
import { makeFieldPosition } from './field-types';
import type { Position } from './models';
import { addField, addFieldKind, defaultFieldWidth } from './add-field';
import { validatePosition } from './services/calculation';
import { parseStoredPosition } from './services/storage';
import { combinationParts } from './combination';
import { weightTotal } from './model-layout';
import { doorBottomSpans } from './door-bottom';

const fixedWindow=():Position=>({...makeFieldPosition('fiksni'),width:2400,height:1200,segments:[{width:2400,opening:'Fiksno'}]});
const stored=(p:Position)=>parseStoredPosition(JSON.parse(JSON.stringify(p)));

describe('dodavanje polja levo i desno',()=>{
 it('od fiksnog prozora pravi trodelni prozor bez promene ukupne širine',()=>{
  let p=fixedWindow();
  expect(defaultFieldWidth(p)).toBe(1200);
  p=addField(p,{side:'left',width:800,opening:'Levo',keepTotal:true});
  expect(p.segments.map(s=>s.width)).toEqual([800,1600]);
  p=addField(p,{side:'right',width:800,opening:'Desno',keepTotal:true});
  expect(p.width).toBe(2400);
  expect(p.segments).toEqual([{width:800,opening:'Levo'},{width:800,opening:'Fiksno'},{width:800,opening:'Desno'}]);
  expect(validatePosition(p)).toEqual([]);
  expect(stored(p).segments).toHaveLength(3);
 });
 it('može da poveća ukupnu širinu i čuva najviše šest polja',()=>{
  let p:Position={...fixedWindow(),width:1600,segments:[{width:1600,opening:'Fiksno'}]};
  p=addField(p,{side:'left',width:400,opening:'Levo + kip',keepTotal:false});
  expect(p.width).toBe(2000);expect(p.segments.map(s=>s.width)).toEqual([400,1600]);
  for(let i=0;i<4;i++)p=addField(p,{side:'right',width:300,opening:'Fiksno',keepTotal:false});
  expect(p.segments).toHaveLength(6);expect(validatePosition(p)).toEqual([]);expect(stored(p).segments).toHaveLength(6);
  expect(()=>addField(p,{side:'right',width:300,opening:'Fiksno',keepTotal:true})).toThrow('najviše 6');
  expect(()=>addField(fixedWindow(),{side:'left',width:2350,opening:'Fiksno',keepTotal:true})).toThrow();
 });
 it('uz vrata dodaje fiksno bočno polje, a prag ostaje ispod krila',()=>{
  const door={...makeFieldPosition('vrata'),width:1300,segments:[{width:1300,opening:'Levo' as const}],doorBottom:'alu24' as const};
  const next=addField(door,{side:'right',width:400,opening:'Fiksno',keepTotal:false});
  expect(next.width).toBe(1700);expect(next.fixedPanels).toMatchObject({right:400,left:0});
  expect(doorBottomSpans(next)).toEqual([{x:0,width:1300}]);
  expect(validatePosition(next)).toEqual([]);expect(stored(next).fixedPanels?.right).toBe(400);
  expect(()=>addField(next,{side:'right',width:300,opening:'Fiksno',keepTotal:false})).toThrow('već postoji');
 });
 it('prozor sa otvaranjem uz vrata pravi kombinaciju vrata i prozora',()=>{
  const door={...makeFieldPosition('vrata'),width:900,segments:[{width:900,opening:'Levo' as const}]};
  const next=addField(door,{side:'left',width:800,opening:'Levo + kip',keepTotal:false});
  expect(next.elementType).toBe('kombinacija');
  expect(next.combination).toMatchObject({windowSide:'left',windowHeight:door.height,alignment:'bottom',doorLeaves:1});
  expect(combinationParts(next)).toMatchObject({doorWidth:900,windowWidth:800});
  expect(validatePosition(next)).toEqual([]);expect(stored(next).combination?.windowSide).toBe('left');
  expect(addFieldKind(next)).toBeNull();
 });
 it('modelu dodaje novo polje u svaki red',()=>{
  const p=makeFieldPosition('model',undefined,'d-balcony-panel-top-sides-double');
  const next=addField(p,{side:'left',width:500,opening:'Fiksno',movement:'fixed',infill:'glass',keepTotal:false});
  expect(next.width).toBe(p.width+500);expect(next.segments[0].width).toBe(next.width);
  for(const row of next.modelLayout!.rows){
   expect(row.cells).toHaveLength(p.modelLayout!.rows[next.modelLayout!.rows.indexOf(row)].cells.length+1);
   expect(next.width*row.cells[0].weight/weightTotal(row.cells)).toBeCloseTo(500);
  }
  expect(validatePosition(next)).toEqual([]);expect(stored(next).modelLayout).toBeTruthy();
 });
 it('ne nudi dodavanje za roletne, nacrtane elemente i kombinacije',()=>{
  for(const type of ['roletna','komarnik','nacrtaj','kombinacija'])expect(addFieldKind(makeFieldPosition(type))).toBeNull();
  expect(addFieldKind(makeFieldPosition('klizni'))).toBe('segments');
 });
});
