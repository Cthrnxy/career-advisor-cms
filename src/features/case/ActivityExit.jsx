import React,{useState,useEffect} from 'react';
import {activityRequirements,activityTasks,editActivity,EXIT_OUTCOMES,exitEvidence,exitFileKey,saveExitRecord,reopenExit} from './activityExit.js';
import {activityRows} from '../calendar/workflowState.js';
import {workflowCandidates} from '../calendar/workflowTasks.js';
import {reconcileWorkdayDates} from '../calendar/historyMigration.js';
import {dateKey} from '../calendar/calendarModel.js';
import {documentTitle} from '../documents/documentLabels.js';
import {fileStore} from '../documents/fileStore.js';
import {validateFile} from '../documents/documentModel.js';
export default function ActivityExit({record,onChange,openExitRequest,onExitRequestHandled}){
 const [panel,setPanel]=useState(null),[draft,setDraft]=useState({}),[index,setIndex]=useState(null),[error,setError]=useState(''),[all,setAll]=useState(false),[busy,setBusy]=useState(false);
 const openActivity=(activity=null,i=null)=>{setIndex(i);setDraft(activity?{...activity}:{type:'Job Searching',date:dateKey(),note:''});setError('');setPanel('Activity')};
 const run=fn=>{try{const next=reconcileWorkdayDates(record,fn(record),workflowCandidates);onChange(()=>next);setError('');setPanel(null)}catch(e){setError(e.message)}};
 const openExit=()=>{setDraft({...record.exitDraft||record.exit||{date:'',outcome:'Job Found',note:''},evidenceConfirmed:false});setError('');setPanel('Exit')};
 useEffect(()=>{if(openExitRequest){openExit();onExitRequestHandled?.()}},[openExitRequest]);
 const input=(key,label,type='text')=><label className="input">{label}<input type={type} value={draft[key]||''} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>;
 const evidence=exitEvidence(record),tasks=activityTasks(record),missing=activityRequirements(record);
 const upload=async file=>{if(!file)return;let key,committed=false;setBusy(true);setError('');try{validateFile(file);key=crypto.randomUUID();await fileStore('put',key,file);const entry={id:key,blobKey:key,name:file.name,title:'Exit evidence',kind:'Other Documents',uploadedAt:new Date().toISOString(),mime:file.type,size:file.size};onChange(c=>({...c,attachments:[...(c.attachments||[]),entry]}));committed=true;setDraft(d=>({...d,evidenceRef:key,evidenceConfirmed:false}));}catch(e){if(key&&!committed)await fileStore('delete',key).catch(()=>{});setError(e.message)}finally{setBusy(false)}};
 return <>
 <details className="case-section"><summary>Activity Records</summary><section className="card"><div className="card-head"><h2>Activity Records</h2><button className="btn primary" onClick={()=>openActivity()}>Add Activity</button></div>
 {tasks.length>0&&<section aria-label="Activity tasks"><h3>To do</h3>{tasks.map(t=><div className="item" key={t.key}><span>{t.type} · Pending</span><button className="btn secondary" onClick={()=>openActivity({type:t.type,date:dateKey(),note:''})}>Complete {t.type}</button></div>)}</section>}
 <p>{record.form==='501'?'501 requires recorded approval, IEP, Job Search and applicable training before Exit.':record.form==='201'?'Exit requires IEP and two completed Job Searching activities. Other activities can also be recorded.':'999 Activity quantity requirements are pending.'}</p>
 <div className="table-scroll"><table><thead><tr><th>Activity</th><th>Completed date</th><th>Notes</th><th>Actions</th></tr></thead><tbody>{activityRows(record).map((a,i)=>({...a,index:i})).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,all?undefined:5).map(a=><tr key={a.id||a.index}><td>{a.type}</td><td>{a.date}</td><td>{a.note||a.source||'—'}</td><td><button className="btn secondary" onClick={()=>openActivity(a,a.index)}>Edit</button><button className="btn secondary" onClick={()=>{if(window.confirm('Delete this Case activity?'))run(r=>editActivity(r,a.index,null))}}>Delete</button></td></tr>)}</tbody></table></div>{activityRows(record).length>5&&<button className="btn secondary" onClick={()=>setAll(v=>!v)}>{all?'Show less':'View all activities'}</button>}
 </section></details>
 <details className="case-section"><summary>Exit Record{record.exitDraft?' · Draft':''}</summary><section className="card"><div className="card-head"><h2>Exit Record</h2><button className="btn primary" onClick={openExit}>{record.exitDraft?'Continue Exit Draft':record.exit?.date?'Edit Exit':'Record Exit'}</button></div>
 <p>{record.exit?.date?`${record.exit.date} · ${record.exit.outcome}`:record.exitDraft?'Exit draft saved. This Case remains pending Exit.':'No completed Exit.'}</p>
 {missing.length>0&&<p>{missing.join(' · ')}</p>}
 {record.followupNeedsReview&&<div role="status"><p>Exit was changed or reopened. Review Follow-up dates; existing records have been preserved.</p><button className="btn secondary" onClick={()=>onChange(r=>({...r,followupNeedsReview:false}))}>I checked Follow-up dates</button></div>}
 {record.exit?.date&&<button className="btn secondary" onClick={()=>{if(window.confirm('Reopen Exit? Follow-up records will be preserved.'))run(reopenExit)}}>Reopen Exit</button>}
 {(record.exitHistory||[]).length>0&&<details><summary>Exit change history</summary>{[...record.exitHistory].reverse().map((h,i)=><p key={i}>{new Date(h.at).toLocaleString()} · {h.action} · {h.before?.date||'—'} → {h.after?.date||'—'} · {h.after?.outcome||h.before?.outcome}{h.after?.note?' · '+h.after.note:''}<br/><small>Outcome: {h.before?.outcome||'—'} → {h.after?.outcome||'—'} · Evidence: {h.before?.evidenceType||'—'} → {h.after?.evidenceType||'—'} · Notes: {h.before?.note||'—'} → {h.after?.note||'—'}</small></p>)}</details>}
 </section></details>
 {error&&!panel&&<p role="alert">{error}</p>}
 {panel&&<div className="backdrop"><section className="dialog" role="dialog" aria-modal="true" aria-label={panel}><div className="modal-head"><h2>{panel==='Activity'?(index===null?'Complete Activity':'Edit Activity'):'Exit Details'}</h2><button className="btn secondary" disabled={busy} aria-label="Close" onClick={()=>setPanel(null)}>×</button></div>{error&&<p role="alert">{error}</p>}
 {panel==='Activity'?<><label className="input">Activity type<select value={draft.type} onChange={e=>setDraft(d=>({...d,type:e.target.value}))}>{['IEP','Job Searching','Other'].map(t=><option key={t}>{t}</option>)}</select></label>{input('date','Completed date','date')}{input('note','Note (optional)')}<button className="btn primary" onClick={()=>run(r=>editActivity(r,index,{type:draft.type,date:draft.date,note:draft.note||''}))}>Save Activity</button></>:<>
 {input('date','Exit date','date')}<label className="input">Outcome<select value={draft.outcome} onChange={e=>setDraft(d=>({...d,outcome:e.target.value}))}>{EXIT_OUTCOMES.map(o=><option key={o}>{o}</option>)}</select></label>{input('note',draft.outcome==='Other'?'Describe outcome':'Note (optional)')}
 <label className="input">Existing Case evidence<select value={draft.evidenceRef||''} onChange={e=>setDraft(d=>({...d,evidenceRef:e.target.value,evidenceConfirmed:false}))}><option value="">Select existing evidence</option>{evidence.map(f=><option key={exitFileKey(f)} value={exitFileKey(f)}>{documentTitle(f)}</option>)}</select></label><label className="input">Or upload Exit evidence<input type="file" disabled={busy} onChange={e=>upload(e.target.files?.[0])}/></label>
 <label className="input">Evidence type<select value={draft.evidenceType||''} onChange={e=>setDraft(d=>({...d,evidenceType:e.target.value,evidenceConfirmed:false}))}><option value="">Select evidence type</option>{['EV','Paystub','Employer Signature'].map(t=><option key={t}>{t}</option>)}</select></label><label><input type="checkbox" checked={!!draft.evidenceConfirmed} onChange={e=>setDraft(d=>({...d,evidenceConfirmed:e.target.checked}))}/> I confirm this evidence can be used for this Exit.</label>
 <div className="right"><button className="btn secondary" disabled={busy} onClick={()=>run(r=>saveExitRecord(r,draft,false))}>Save Exit Draft</button><button className="btn primary" disabled={busy} onClick={()=>run(r=>saveExitRecord(r,draft,true))}>{record.exit?.date?'Save Completed Exit':'Complete Exit'}</button></div></>}
 </section></div>}
 </>;
}
