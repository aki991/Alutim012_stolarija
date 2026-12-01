import { describe, expect, it } from 'vitest';
import { makeFieldPosition } from './field-types';
import { makePosition } from './catalog';
import type { Position, Settings } from './models';
import { defaults, positionCost, positionReviewLabel } from './services/calculation';
import { parseStoredPosition } from './services/storage';
import { makeShutter } from './shutters';

const settings:Settings={...defaults,prices:{...defaults.prices,mosquito:20,shutter:40}};
const net=(type:Position['mosquitoType'],width:number,height:number):Position=>({...makeFieldPosition('komarnik'),width,height,mosquitoType:type,installation:false});
const line=(p:Position,s=settings)=>positionCost(p,s).lines.find(item=>item.name.startsWith('Komarnik'));

describe('tipovi komarnika',()=>{
 it('fiksni i plise imaju svoje početne cene, a rolo koristi dosadašnju cenu komarnika',()=>{
  expect(line(net('fixed',1000,1500))).toMatchObject({name:'Komarnik fiksni',amount:1.5*17.5});
  expect(line(net('pleated',1000,1500))).toMatchObject({name:'Komarnik plise',amount:1.5*30});
  expect(line(net('roll',1000,1500))).toMatchObject({name:'Komarnik rolo',amount:1.5*20});
  expect(line(net(undefined,1000,1500))?.name).toBe('Komarnik rolo');
 });
 it('rolo, plise i fiksni se računaju najmanje kao 1 m² po komadu',()=>{
  const small=line(net('fixed',600,800))!;
  expect(small.amount).toBeCloseTo(17.5);
  expect(small.basis).toBe('0.48 m² (obračun najmanje 1 m²) × 17.5 €');
  expect(line(net('pleated',500,500))!.amount).toBeCloseTo(30);
  expect(line(net('roll',500,500))!.amount).toBeCloseTo(20);
  const quantity=positionCost({...net('fixed',600,800),quantity:3},settings);
  expect(quantity.total).toBeCloseTo(3*17.5);
 });
 it('američki se računa po stvarnoj kvadraturi i čeka cenu dok nije uneta',()=>{
  const p=net('american',600,800);
  const pending=positionCost(p,settings);
  expect(pending.requiresReview).toBe(true);
  expect(positionReviewLabel(p)).toBe('Cena američkog komarnika po upitu');
  const priced=positionCost(p,{...settings,prices:{...settings.prices,mosquitoAmerican:40}});
  expect(priced.requiresReview).toBe(false);
  expect(priced.lines.find(item=>item.name==='Komarnik američki')!.amount).toBeCloseTo(0.48*40);
 });
 it('komarnik kao dodatna oprema koristi izabrani tip i minimum',()=>{
  const p:Position={...makePosition(),mosquito:true,mosquitoType:'pleated',accessoryDimensions:{mosquito:{width:500,height:600}}};
  expect(positionCost(p,settings).lines.find(item=>item.name==='Komarnik plise')!.amount).toBeCloseTo(30);
 });
 it('cenovnik u timu bez novih stopa koristi početne cene za plise i fiksni',()=>{
  const {mosquitoPleated:_p,mosquitoFixed:_f,...older}=settings.prices;
  expect(line(net('fixed',1000,2000),{...settings,prices:older})!.amount).toBeCloseTo(35);
  expect(line(net('pleated',1000,2000),{...settings,prices:older})!.amount).toBeCloseTo(60);
 });
 it('tip se čuva, a nepoznat tip se odbija',()=>{
  const p=net('fixed',1000,1000);
  expect(parseStoredPosition(JSON.parse(JSON.stringify(p))).mosquitoType).toBe('fixed');
  expect(()=>parseStoredPosition(JSON.parse(JSON.stringify({...p,mosquitoType:'magnetni'})))).toThrow();
 });
});

describe('roletna najmanje 1 m²',()=>{
 it('samostalna roletna',()=>{
  const p:Position={...makeFieldPosition('roletna'),width:600,height:900,installation:false};
  const shutter=positionCost(p,settings).lines.find(item=>item.name==='Roletne')!;
  const big=positionCost({...p,width:2000,height:2000},settings).lines.find(item=>item.name==='Roletne')!;
  const area=Number(big.basis.split(' ')[0]),rate=big.amount/area;
  expect(shutter.amount).toBeCloseTo(rate);
  expect(shutter.basis).toContain('(obračun najmanje 1 m²)');
 });
 it('roletna kao dodatna oprema',()=>{
  const p:Position={...makePosition(),width:500,height:600,segments:[{width:500,opening:'Levo + kip'}],shutter:true,shutterConfig:makeShutter('facade')};
  const shutter=positionCost(p,settings).lines.find(item=>item.name==='Roletna')!;
  expect(shutter.basis).toContain('(obračun najmanje 1 m²)');
  const rate=Number(shutter.basis.split('× ')[1].replace(' €',''));
  expect(shutter.amount).toBeCloseTo(rate);
 });
});
