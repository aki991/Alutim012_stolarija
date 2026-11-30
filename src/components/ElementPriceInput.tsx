import { useState, type ComponentPropsWithoutRef } from 'react';

type Props=Omit<ComponentPropsWithoutRef<'input'>,'value'|'onChange'|'type'>&{
 manualPrice:number|null;allocationUnit?:number;automaticUnit?:number;onChange:(base:number|null)=>void;
 /** Turns the typed final price (with installation and travel) into the stored base price. */
 toBase?:(finalUnit:number)=>number;
};
/** Edit the displayed price, retaining the base price for future cost changes. */
export function ElementPriceInput({manualPrice,allocationUnit=0,automaticUnit,onChange,toBase,...props}:Props){
 const [draft,setDraft]=useState<string|null>(null);
 return <input {...props} type="number" inputMode="decimal" min={toBase?0:allocationUnit} max={1e8} step="any"
  value={draft??(manualPrice===null?'':Number((manualPrice+allocationUnit).toFixed(2)))} placeholder={automaticUnit===undefined?undefined:String(Number(automaticUnit.toFixed(6)))}
  onFocus={e=>e.currentTarget.select()} onBlur={()=>setDraft(null)}
  onChange={e=>{const value=e.target.value;setDraft(value);if(value===''){onChange(null);return;}const amount=Number(value);if(!Number.isFinite(amount)||amount>1e8)return;if(toBase){if(amount>=0)onChange(toBase(amount));}else if(amount>=allocationUnit)onChange(amount-allocationUnit);}}/>;
}
