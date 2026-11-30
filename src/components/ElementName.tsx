import { useEffect, useRef, useState } from 'react';
import type { Position } from '../models';
import { Field, Modal } from './UI';

export const maxElementNameLength=100;

/** Editable element name on the measuring screen, so it can be set before the element is added to the job. */
export function ElementNameField({position,onChange,className='visual-control element-name-control'}:{position:Position;onChange:(patch:Partial<Position>)=>void;className?:string}){
 return <section className={className}>
  <Field label="Naziv elementa"><input maxLength={maxElementNameLength} value={position.name} placeholder="npr. Fiksni prozor u kuhinji" onChange={event=>onChange({name:event.target.value})}/></Field>
 </section>;
}

/** Rename an element straight from the job overview. */
export function RenameElementDialog({position,onSave,onClose}:{position:Position;onSave:(name:string)=>void;onClose:()=>void}){
 const [name,setName]=useState(position.name),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{input.current?.focus();input.current?.select();},[]);
 const trimmed=name.trim();
 return <Modal title="Promeni naziv elementa" onClose={onClose}>
  <form className="dimension-dialog rename-element-dialog" onSubmit={event=>{event.preventDefault();if(trimmed)onSave(trimmed);}}>
   <Field label="Naziv elementa"><input ref={input} maxLength={maxElementNameLength} value={name} onChange={event=>setName(event.target.value)}/></Field>
   {!trimmed&&<p className="field-error" role="alert">Unesite naziv elementa.</p>}
   <div className="modal-footer"><button type="button" className="field-button field-button-light" onClick={onClose}>Otkaži</button><button type="submit" className="field-button field-button-yellow" disabled={!trimmed}>Sačuvaj naziv</button></div>
  </form>
 </Modal>;
}
