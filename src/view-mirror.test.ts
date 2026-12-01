import { describe, expect, it } from 'vitest';
import { makeFieldPosition } from './field-types';
import type { Position } from './models';
import { mirrorPosition, withView } from './view-orientation';
import { validatePosition } from './services/calculation';
import { bounds, mirrorGeometry, presetGeometry, signedArea, validateGeometry } from './custom/geometry';
import { openingRegions, regionContains } from './custom/openings';
import { catalogModels } from './catalog-models';

const apply=(p:Position,view:'inside'|'outside')=>({...p,...withView(p,view)});

describe('promena pogleda okreće crtež u ogledalu',()=>{
 it('krila zamene redosled i stranu otvaranja, a dvostruka promena vraća početni crtež',()=>{
  const p:Position={...makeFieldPosition('prozor'),width:2000,segments:[{width:1200,opening:'Levo + kip'},{width:800,opening:'Fiksno'}]};
  const inside=apply(p,'inside');
  expect(inside.view).toBe('inside');
  expect(inside.segments).toEqual([{width:800,opening:'Fiksno'},{width:1200,opening:'Desno + kip'}]);
  expect(validatePosition(inside)).toEqual([]);
  const back=apply(inside,'outside');
  expect(back.segments).toEqual(p.segments);
 });
 it('isti izbor pogleda ne menja crtež',()=>{
  const p=makeFieldPosition('prozor');
  expect(withView(p,'outside')).toEqual({view:'outside'});
 });
 it('bočna fiksna polja i glavno krilo vrata menjaju stranu',()=>{
  const p:Position={...makeFieldPosition('vrata'),width:1800,fixedPanels:{top:0,bottom:0,left:400,right:0},segments:[{width:700,opening:'Levo'},{width:700,opening:'Desno'}],mainLeaf:'left'};
  const inside=apply(p,'inside');
  expect(inside.fixedPanels).toEqual({top:0,bottom:0,left:0,right:400});
  expect(inside.mainLeaf).toBe('right');
  expect(inside.segments.map(s=>s.opening)).toEqual(['Levo','Desno']);
 });
 it('kombinacija zadržava vrata pre prozora, a prozor prelazi na drugu stranu',()=>{
  const p=makeFieldPosition('kombinacija');
  const inside=apply(p,'inside');
  expect(inside.combination?.windowSide).not.toBe(p.combination?.windowSide);
  expect(inside.combination?.doorLeaves).toBe(p.combination?.doorLeaves);
  expect(validatePosition(inside)).toEqual([]);
 });
 it('kataloški raspored obrće polja, kretanje i ugaoni spoj',()=>{
  const layout=catalogModels.map(m=>m.layout).find(l=>l?.cornerAfter!==undefined&&l.rows[0].cells.length>=3)!;
  const cells=layout.rows[0].cells;
  const p={...makeFieldPosition('prozor'),modelLayout:layout} as Position;
  const mirrored=mirrorPosition(p).modelLayout!;
  expect(mirrored.cornerAfter).toBe(cells.length-layout.cornerAfter!);
  expect(mirrored.rows[0].cells.map(c=>c.weight)).toEqual([...cells].reverse().map(c=>c.weight));
  const turn={...p,modelLayout:{system:'Test',rows:[{weight:1,cells:[{movement:'tiltLeft' as const,infill:'glass' as const,weight:1},{movement:'slideRight' as const,infill:'glass' as const,weight:2}]}]}};
  expect(mirrorPosition(turn).modelLayout!.rows[0].cells.map(c=>[c.movement,c.weight])).toEqual([['slideLeft',2],['tiltRight',1]]);
 });
 it('nacrtan oblik se ogleda u istim merama i zadržava otvaranje u ogledalu',()=>{
  const g=presetGeometry('trapezoid');
  g.bars.push({id:'vertical',a:{x:1200,y:200},b:{x:1200,y:1600}});
  const left=openingRegions(g).find(region=>regionContains(region,{x:600,y:900}))!;
  g.openings=[{region:left.id,side:'left',tilt:true}];
  const p:Position={...makeFieldPosition('prozor'),elementType:'nacrtaj',customGeometry:g,width:bounds(g).width,height:bounds(g).height,segments:[{width:bounds(g).width,opening:'Fiksno'}]};
  const mirrored=mirrorPosition(p).customGeometry!;
  expect(bounds(mirrored)).toEqual(bounds(g));
  expect(validateGeometry(mirrored)).toEqual([]);
  const regions=openingRegions(mirrored);
  const mark=mirrored.openings![0];
  expect(mark.side).toBe('right');
  const region=regions.find(r=>r.id===mark.region)!;
  expect(regionContains(region,{x:2400-600,y:900})).toBe(true);
 });
 it('luk i nepravilan oblik ostaju ispravni, a dvostruko ogledanje vraća iste tačke',()=>{
  for(const shape of ['arch','triangle','trapezoid','circle'] as const){
   const g=presetGeometry(shape);
   const mirrored=mirrorGeometry(g);
   expect(validateGeometry(mirrored)).toEqual([]);
   expect(Math.sign(signedArea(mirrored))).toBe(Math.sign(signedArea(g)));
   expect(bounds(mirrored)).toEqual(bounds(g));
   const twice=mirrorGeometry(mirrored);
   expect(twice.points.map(p=>[p.id,Math.round(p.x),Math.round(p.y)])).toEqual(g.points.map(p=>[p.id,Math.round(p.x),Math.round(p.y)]));
  }
 });
});
