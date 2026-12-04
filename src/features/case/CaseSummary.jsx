import {reconcileWorkdayDates} from '../calendar/historyMigration.js';
import {workflowCandidates} from '../calendar/workflowTasks.js';
import {recordApplicationNumber} from './enrollment.js';
import React,{forwardRef,useEffect,useImperativeHandle,useState} from 'react';
import './case.css';

const CaseSummary=forwardRef(function CaseSummary({client,record,onChange,onEnroll},ref){
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState({}),[error,setError]=useState('');
 const [baseline,setBaseline]=useState('{}');
 const dirty=editing&&JSON.stringify(draft)!==baseline;
 const confirmLeave=()=>!dirty||window.confirm('Discard unsaved Overview changes?');
 useImperativeHandle(ref,()=>({confirmLeave}));
 useEffect(()=>{const warn=e=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty]);
 const start=()=>{setDraft({program:record.program||client.program||'',applicationDate:record.applicationDate||'',applicationNumber:record.applicationNumber||'',enrollmentDate:record.enrollmentDate||''});setBaseline(JSON.stringify({program:record.program||client.program||'',applicationDate:record.applicationDate||'',applicationNumber:record.applicationNumber||'',enrollmentDate:record.enrollmentDate||''}));setError('');setEditing(true)};
 const save=e=>{e.preventDefault();if(!draft.program.trim()){setError('Program is required.');return}try{const next=recordApplicationNumber({...record,...draft,program:draft.program.trim()},draft.applicationNumber);onChange(()=>reconcileWorkdayDates(record,next,workflowCandidates))}catch(e){setError(e.message);return}setEditing(false)};
 const items=[['Funding',record.form],['Program',record.program||client.program],['Application Date',record.applicationDate],['Application Number',record.applicationNumber],['Enrollment Date',record.enrollmentDate],['Exit Date',record.exit?.date]];
 return <section className="card case-summary"><div className="card-head"><div><h2>Overview</h2></div><div className="case-overview-actions"><button className="btn secondary" onClick={start}>{record.exportedAt&&!record.enrolled?'Add Application Number':'Edit Overview'}</button></div></div><div className="field-grid">{items.map(([label,value])=><div className="label-value" key={label}><span>{label}</span><strong>{value||'—'}</strong></div>)}</div>
 {editing&&<div className="backdrop"><form className="dialog" onSubmit={save}><div className="modal-head"><h2>Edit Overview</h2><button type="button" className="btn secondary" aria-label="Close summary" onClick={()=>{if(confirmLeave())setEditing(false)}}>×</button></div>{[['program','Program','text'],['applicationDate','Application Date','date'],['applicationNumber','Government Application Number (entered by CA)','text'],['enrollmentDate','Enrollment Date','date']].map(([key,label,type])=><label className="input" key={key}>{label}<input type={type} required={key==='program'} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}{error&&<p role="alert">{error}</p>}<div className="right"><button type="button" className="btn secondary" onClick={()=>{if(confirmLeave())setEditing(false)}}>Cancel</button><button className="btn primary">Save Changes</button></div></form></div>}
 </section>
});
export default CaseSummary;
