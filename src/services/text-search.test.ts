import { describe, expect, it } from 'vitest';
import { matchesTextSearch } from './text-search';

describe('Pretraga cenovnika',()=>{
 it('nalazi sve reči nezavisno od redosleda, velikih slova i dijakritike',()=>{
  expect(matchesTextSearch('70 pvc RAM','Profili','PVC ram 70 mm')).toBe(true);
  expect(matchesTextSearch('vozice','Višekanalne vođice')).toBe(false);
  expect(matchesTextSearch('VODJICE','Višekanalne vođice')).toBe(true);
  expect(matchesTextSearch('sklopivi okov','Okovi','Doplata za sklopivi okov')).toBe(true);
  expect(matchesTextSearch('   ','Profili')).toBe(true);
 });
 it('zahteva da postoje sve zadate reči',()=>{
  expect(matchesTextSearch('motor komarnik','Dodaci','Motor za komarnik')).toBe(true);
  expect(matchesTextSearch('motor komarnik','Posebni sistemi','Motorni pogon')).toBe(false);
 });
});

describe('Pretraga poslova',()=>{
 it('nalazi kupca bez kvačica i sa dj ili d umesto đ',()=>{
  expect(matchesTextSearch('petrovic','AT-2026-012','Porodica Petrović','Vojvođanska 24, Pančevo')).toBe(true);
  expect(matchesTextSearch('PETROVIĆ pancevo','AT-2026-012','Porodica Petrović','Vojvođanska 24, Pančevo')).toBe(true);
  expect(matchesTextSearch('djuric','Saša Đurić')).toBe(true);
  expect(matchesTextSearch('duric','Saša Đurić')).toBe(true);
  expect(matchesTextSearch('Đurić','Sasa Djuric')).toBe(true);
  expect(matchesTextSearch('at-2026-012','AT-2026-012','Petrović')).toBe(true);
  expect(matchesTextSearch('jovanovic','Porodica Petrović')).toBe(false);
 });
});
