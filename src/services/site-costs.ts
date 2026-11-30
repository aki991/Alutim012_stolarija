import type { Job } from '../models';

export type SiteCosts={installation?:number;travel?:number};
export const siteTravel=(job:Job)=>job.siteCosts?.travel??job.transport;
export const hasInstallationTotal=(job:Job)=>job.siteCosts?.installation!==undefined;
export function isSiteCosts(value:unknown):value is SiteCosts{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([key,amount])=>['installation','travel'].includes(key)&&typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&amount<=1e8);
}

/**
 * Share an amount in proportion to each weight. Shares are exact, not rounded to cents, so an element's
 * price changes smoothly with its own weight and a typed final price can always be matched exactly.
 * Site costs use each element's price as its weight, so a 500 € element carries five times the cost of a 100 € one.
 */
export function spreadSiteCosts(amount:number,weights:number[]){
 const valid=weights.map(w=>Number.isFinite(w)&&w>0?w:0),total=valid.reduce((a,b)=>a+b,0);
 if(!total)return {shares:valid.map(()=>0),unallocated:amount};
 return {shares:valid.map(w=>amount*w/total),unallocated:0};
}
