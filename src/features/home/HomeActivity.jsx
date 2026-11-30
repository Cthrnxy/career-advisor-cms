import React,{useState} from 'react';
import {editActivity,activityTasks} from '../case/activityExit.js';
import {dateKey} from '../calendar/calendarModel.js';
export default function HomeActivity({client,record,taskKey,onChange,onClose}){
 const type=taskKey==='activity-iep'?'IEP':'Job Searching';
 const [date,setDate]=useState(dateKey()),[note,setNote]=useState(''),[error,setError]=useState('');
 const save=()=>{try{if(!activityTasks(record).some(t=>t.key===taskKey))throw Error('This task is already completed or is no longer available.');const next=editActivity(record,null,{type,date,note});onChange(()=>next);onClose()}catch(e){setError(e.message)}};
 return <div className="backdrop"><section className="dialog" role="dialog" aria-modal="true" aria-label="Complete Activity"><div className="modal-head"><h2>Complete {type}</h2><button className="btn secondary" aria-label="Close" onClick={onClose}>×</button></div><p>{client.name} · {record.form} · {record.program||'—'} · {record.applicationNumber||record.id}</p>{error&&<p role="alert">{error}</p>}<label className="input">Completed date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label className="input">Note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><button className="btn primary" onClick={save}>Save Activity</button></section></div>;
}
