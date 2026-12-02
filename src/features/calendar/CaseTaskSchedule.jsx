import {recordLegacyAction} from './legacyTasks.js';
import React,{useState} from 'react';
import {workdayTasks,scheduleProblem,suggestedDate,quarterBounds,addDays,dayCapacity,taskHistory} from './workdayModel.js';
import {dateKey} from './calendarModel.js';
export default function CaseTaskSchedule({clients,clientId,record,onSchedule,onChange,onHistory,expanded=false}){
 const tasks=workdayTasks(clients).filter(t=>t.clientId===clientId&&t.id===record.id&&!t.completed);
 const [actualDate,setActualDate]=useState(dateKey()),[actionNote,setActionNote]=useState('');
 const [key,setKey]=useState(''),[date,setDate]=useState(dateKey()),[message,setMessage]=useState('');
 const task=tasks.find(t=>t.key===key)||tasks[0];
 const problem=task?scheduleProblem(clients,task,date):'',suggestion=task?suggestedDate(clients,task,date):null,bounds=task?quarterBounds(task):null;
 const save=value=>{try{onSchedule(task,value);setMessage(value?'Work date saved.':'Moved to unscheduled.')}catch(e){setMessage(e.message)}};
 return <details className="case-section" open={expanded||undefined}><summary>Task Schedule &amp; History</summary><div className="card">{onHistory&&<button className="btn" onClick={onHistory}>Open Task History</button>}
 {!task?<p>No pending tasks for this Case.</p>:<><label className="input">Task<select value={task.key} onChange={e=>{const next=tasks.find(t=>t.key===e.target.value);setKey(next.key);setDate(next.date||dateKey());setMessage('')}}>{tasks.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}</select></label>
 {task.needsReview&&<p role="status">Workflow dates changed or this date needs review. Confirm a valid work date.</p>}<p>Planned: {task.date||'Not scheduled'}{task.dueDate?' · Due: '+task.dueDate:''}</p>
 <p>Business days only. Maximum 5 automatic tasks per day; appointments are separate.</p>{bounds&&<p>Assigned quarter: {bounds.start} – {addDays(bounds.end,-1)}</p>}
 <label className="input">Planned work date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><p>Other automatic tasks: {dayCapacity(clients,date,task.key)}/5</p>{problem&&<p>{problem}</p>}
 <div className="wd-actions">{suggestion&&suggestion!==date&&<button className="btn secondary" onClick={()=>setDate(suggestion)}>Use suggested date: {suggestion}</button>}<button className="btn primary" disabled={!!problem} onClick={()=>save(date)}>Save work date</button><button className="btn secondary" onClick={()=>save(null)}>Move to unscheduled</button></div>
 {task.legacy&&<section><h3>Imported Reminder</h3><label className="input">Actual action date<input type="date" value={actualDate} onChange={e=>setActualDate(e.target.value)}/></label><label className="input">Action / reason<input value={actionNote} onChange={e=>setActionNote(e.target.value)}/></label>{['completed','dismissed'].map(status=><button className="btn" key={status} onClick={()=>{try{const next=recordLegacyAction(record,task.legacyId,{date:actualDate,note:actionNote,status});onChange(()=>next);setActionNote('');setMessage('Reminder updated. Case evidence and activities are unchanged.')}catch(e){setMessage(e.message)}}}>{status==='completed'?'Complete Reminder':'Dismiss Reminder'}</button>)}</section>}{message&&<p role="status">{message}</p>}<details><summary>History</summary>{taskHistory(task).map((h,i)=><p key={i}>{h.at} · {h.action} · {h.detail}</p>)}{!taskHistory(task).length&&<p>No recorded changes yet.</p>}</details></>}
 </div></details>;
}
