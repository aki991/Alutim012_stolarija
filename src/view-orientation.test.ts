import { describe, expect, it } from 'vitest';
import { makeFieldPosition } from './field-types';
import type { Position } from './models';
import { elementView, hasSwingLeaves, openingDirectionOf, viewSpecification } from './view-orientation';
import { parseStoredPosition } from './services/storage';

const stored=(p:Position)=>parseStoredPosition(JSON.parse(JSON.stringify(p)));

describe('pogled i smer otvaranja',()=>{
 it('podrazumevano je pogled spolja i otvaranje ka unutra',()=>{
  const p=makeFieldPosition('prozor');
  expect([elementView(p),openingDirectionOf(p)]).toEqual(['outside','inward']);
  expect(viewSpecification(p)).toBe('Pogled spolja · Otvaranje ka unutra');
 });
 it('čuva izbor korisnika i upisuje ga u specifikaciju',()=>{
  const p={...makeFieldPosition('vrata'),view:'inside' as const,openingDirection:'outward' as const};
  expect(viewSpecification(p)).toBe('Pogled iznutra · Otvaranje ka spolja');
  expect(stored(p)).toMatchObject({view:'inside',openingDirection:'outward'});
  expect(()=>stored({...p,view:'top' as never})).toThrow();
  expect(()=>stored({...p,openingDirection:'up' as never})).toThrow();
 });
 it('smer otvaranja se ne navodi za fiksne i klizne elemente',()=>{
  const fixed=makeFieldPosition('fiksni');
  expect(hasSwingLeaves(fixed)).toBe(false);
  expect(viewSpecification(fixed)).toBe('Pogled spolja');
  expect(hasSwingLeaves(makeFieldPosition('klizni'))).toBe(false);
  expect(hasSwingLeaves(makeFieldPosition('kombinacija'))).toBe(true);
 });
 it('roletne i komarnici nemaju izbor pogleda',()=>{
  expect(viewSpecification(makeFieldPosition('roletna'))).toBeUndefined();
  expect(viewSpecification(makeFieldPosition('komarnik'))).toBeUndefined();
 });
});

describe('naziv elementa',()=>{
 it('element mora imati naziv, a svoj naziv se čuva',async()=>{
  const { validatePosition }=await import('./services/calculation');
  const p={...makeFieldPosition('prozor'),name:'Fiksni prozor u kuhinji'};
  expect(validatePosition(p)).toEqual([]);
  expect(stored(p).name).toBe('Fiksni prozor u kuhinji');
  expect(validatePosition({...p,name:'   '})).toContain('Unesite naziv elementa.');
 });
});
