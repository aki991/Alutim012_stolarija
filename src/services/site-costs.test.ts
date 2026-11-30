import { describe, expect, it } from 'vitest';
import type { Job } from '../models';
import { catalog, makePosition } from '../catalog';
import { calculate, defaults, manualBaseForUnit, positionCost, positionCostInJob } from './calculation';
import { isSiteCosts, spreadSiteCosts } from './site-costs';
import { parseBackup } from './storage';

const job=():Job=>({id:'AT-TEST',customer:{name:'Kupac',phone:'',email:'',address:'',building:''},date:'',technician:'Majstor',notes:'',status:'Merenje',positions:[{...makePosition(),manualPrice:400},{...makePosition(catalog[7]),manualPrice:500}],package:'Standard',discount:0,transport:35,siteCosts:{installation:100,travel:100},extraWork:'',extraCost:0,validity:'',delivery:'',payment:'',updated:'',vatMode:'none'});

describe('Montaža i put u cenama elemenata',()=>{
 it('primer 400 + 500 i 100 montaža + 100 put raspoređuje troškove srazmerno ceni',()=>{
  const c=calculate(job(),defaults);
  // 200 € × 400/900 = 88,89 € and 200 € × 500/900 = 111,11 €.
  c.positions.forEach((p,i)=>expect(p.unit).toBeCloseTo([488.89,611.11][i],2));
  expect(c.positions.map(p=>p.total)).toEqual([488.89,611.11]);
  expect(c.services).toBe(0);expect(c.elements).toBe(1100);expect(c.total).toBe(1100);
 });
 it('primer korisnika: 500, 300 i 200 € sa 300 € montaže i puta dobijaju 150, 90 i 60 €',()=>{
  const j={...job(),siteCosts:{installation:200,travel:100},positions:[500,300,200].map(manualPrice=>({...makePosition(),manualPrice}))};
  expect(calculate(j,defaults).positions.map(p=>p.allocationUnit)).toEqual([150,90,60]);
 });
 it('ukupna montaža zamenjuje automatsku montažu i ne dobija dodatnu maržu',()=>{
  const j=job();j.positions=j.positions.map(p=>({...p,manualPrice:null}));
  const settings={...defaults,prices:{...defaults.prices,marginPercent:20}};
  const c=calculate(j,settings);
  const bases=j.positions.map(p=>positionCost({...p,installation:false},settings).calculated),sum=bases[0]+bases[1];
  j.positions.forEach((p,i)=>{
   expect(c.positions[i].calculated).toBeCloseTo(bases[i]+200*bases[i]/sum,1);
   expect(c.positions[i].lines.some(line=>line.name==='Montaža')).toBe(false);
  });
 });
 it('raspodeljuje srazmerno ceni, uz tačan zbir čak i kada preostane jedan cent',()=>{
  const j=job();j.positions[0].quantity=2;
  const c=calculate(j,defaults);
  // Bases 800 € and 500 €: 200 € × 8/13 and × 5/13.
  expect(c.positions.map(p=>p.total)).toEqual([923.08,576.92]);expect(c.total).toBe(1500);
  for(const weights of [[3,6],[2,1],[7,3,8],[100,99],[50000,30000,20000]])for(const cents of [1,10000,20000,19999]){
   const {shares}=spreadSiteCosts(cents,weights),total=weights.reduce((a,b)=>a+b,0);
   expect(shares.reduce((a,b)=>a+b,0)).toBeCloseTo(cents,6);
   weights.forEach((w,i)=>expect(shares[i]).toBeCloseTo(cents*w/total,6));
  }
  expect(spreadSiteCosts(500,[0,0])).toEqual({shares:[0,0],unallocated:500});
 });
 it('bez cena elemenata troškovi se dele jednako po komadu',()=>{
  const j={...job(),positions:job().positions.map((p,i)=>({...p,manualPrice:0,quantity:i+1}))};
  expect(calculate(j,defaults).positions.map(p=>p.total)).toEqual([66.67,133.33]);
 });
 it('promena broja elemenata ponovo raspoređuje trošak i ne menja osnovne cene',()=>{
  const j=job(),snapshot=structuredClone(j);
  expect(calculate({...j,positions:[j.positions[1]]},defaults).positions[0].unit).toBe(700);
  const added={...makePosition(),manualPrice:300};
  const preview=positionCostInJob(j,added,defaults);
  // 300 € of 1200 € in prices carries a quarter of the 200 € costs.
  expect(preview.unit).toBeCloseTo(350);
  expect(j).toEqual(snapshot);
 });
 it('ručno izmenjena prikazana cena ne dobija trošak drugi put pri ponovnom učitavanju',()=>{
  const j=job();
  j.positions[0].manualPrice=manualBaseForUnit(j,j.positions[0],defaults,550);
  const stored=parseBackup({jobs:[j],settings:defaults}).jobs[0];
  expect(calculate(stored,defaults).positions[0].unit).toBeCloseTo(550,2);
  const base=stored.positions[0].manualPrice!,changed=calculate({...stored,siteCosts:{installation:100,travel:200}},defaults);
  expect(changed.positions[0].unit).toBeCloseTo(base+300*base/(base+500),1);
  for(const target of [100,99.99,100.01,450,1000,1234.56])expect(positionCostInJob(j,{...j.positions[0],manualPrice:manualBaseForUnit(j,j.positions[0],defaults,target)},defaults).unit).toBeCloseTo(target,2);
 });
 it('popust i PDV primenjuje jednom na ukupan iznos sa uključenim troškovima',()=>{
  const c=calculate({...job(),discount:10,vatMode:'exclusive',vat:20},defaults);
  expect(c.discount).toBe(110);expect(c.net).toBe(990);expect(c.total).toBe(1188);
  expect(calculate({...job(),manualTotal:999},defaults).total).toBe(999);
 });
 it('zadržava zbir starih poslova i čuva nove troškove u rezervnoj kopiji',()=>{
  const j=job();delete j.siteCosts;
  expect(calculate(j,defaults).total).toBe(935);
  expect(calculate({...j,siteCosts:{travel:0}},defaults).total).toBe(900);
  expect(parseBackup({jobs:[job()],settings:defaults}).jobs[0].siteCosts).toEqual({installation:100,travel:100});
  for(const bad of [null,[],{installation:-1},{travel:'100'},{travel:Infinity},{extra:1}]){
   expect(isSiteCosts(bad)).toBe(false);
   expect(()=>parseBackup({jobs:[{...job(),siteCosts:bad}],settings:defaults})).toThrow();
  }
 });
});
