import {eventTimeRange} from './eventEditorModel.js';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
export default function EventPreview({item,anchor,onClose,onOpen}){
 const ref=useRef(null),[position,setPosition]=useState({left:16,top:100});
 useLayoutEffect(()=>{
  const place=()=>{const bounds=anchor?.getBoundingClientRect?.(),width=Math.min(360,window.innerWidth-32),height=ref.current?.offsetHeight||220;let left=bounds?bounds.right+10:(window.innerWidth-width)/2;let top=bounds?bounds.top:100;if(left+width>window.innerWidth-16){left=bounds?bounds.left-width-10:left;if(bounds&&left<16){left=bounds.left;top=bounds.bottom+8}}setPosition({left:Math.max(16,Math.min(left,window.innerWidth-width-16)),top:Math.max(16,Math.min(top,window.innerHeight-height-16))})};
  place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)};
 },[anchor,item.key]);
 useEffect(()=>{ref.current?.querySelector('button')?.focus();const outside=e=>{if(!ref.current?.contains(e.target)&&!anchor?.contains(e.target))onClose()};document.addEventListener('pointerdown',outside);return()=>{document.removeEventListener('pointerdown',outside);if(anchor?.isConnected)anchor.focus()}},[anchor]);
 return <section ref={ref} className="wd-event-preview" role="dialog" aria-label="Event summary" style={position} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}}}>
 <header><h2>{item.label}</h2><button type="button" aria-label="Close event summary" onClick={onClose}>×</button></header>
 {item.name&&<p className="wd-preview-client">{item.name}</p>}
 {item.type==='Appointment'||item.manual?<p>{item.date}{item.time?' · '+eventTimeRange(item):''}</p>:<><p>Planned: {item.date||'Not scheduled'}{item.dueDate&&<><br/>Due: {item.dueDate}</>}</p><p>Form {item.record.form}{item.record.program?' · '+item.record.program:''}</p></>}
 <p className="wd-preview-status">{item.type} · {item.completed?'Completed':'Pending'}</p>
 <footer><button className="btn primary" onClick={()=>onOpen(item)}>{item.manual?'Open Task':item.type==='Appointment'?'Open Appointment':item.type==='Follow-up'?'Open Follow-up':'Open Case'}</button></footer>
 </section>;
}
