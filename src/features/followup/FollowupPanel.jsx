import SupportPdfPreview from '../enrollment/SupportPdfPreview.jsx';
import followupSchema from '../enrollment/followupSchema.json';
import VerificationForm from './VerificationForm.jsx';
import React,{useState,useEffect,useRef,useImperativeHandle,forwardRef} from 'react';
import {METHODS,RESULTS,EMPLOYMENT,saveRound,addAttempt,quarterLabel,roundStatus} from './followupModel.js';
import {sharedRound,verificationValues,changeVerification,followupDraftSnapshot} from './verificationModel.js';
import {dateKey} from '../calendar/calendarModel.js';
import {fileStore} from '../documents/fileStore.js';
import {validateFile} from '../documents/documentModel.js';
import {documentTitle} from '../documents/documentLabels.js';
const FollowupPanel=forwardRef(function FollowupPanel({record,client,index,onChange,onClose,fullPage=false,workspace=false},ref){
 const round=record.followups?.[index]||{},previous=record.followups?.[index-1];
 const initial=()=>({...sharedRound(round),date:sharedRound(round).date||dateKey(),employment:round.employment||'Unknown'});
 const [draft,setDraft]=useState(initial),[baseline,setBaseline]=useState(()=>followupDraftSnapshot(initial()));
 const emptyAttempt=()=>({date:dateKey(),method:'Phone',result:'Reached',note:''});
 const [attemptBaseline,setAttemptBaseline]=useState(()=>JSON.stringify(emptyAttempt()));
 const leaving=useRef(false);
 const [attempt,setAttempt]=useState(emptyAttempt);
 const [verification,setVerification]=useState(workspace);
 const [formBusy,setFormBusy]=useState(false);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const dirty=followupDraftSnapshot(draft)!==baseline||JSON.stringify(attempt)!==attemptBaseline;
 const confirmLeave=()=>{if(leaving.current)return true;if(busy||formBusy){setError('Wait for the file operation to finish.');return false}return !dirty||window.confirm('Discard unsaved Follow-up, verification form or contact attempt changes?')};
 useImperativeHandle(ref,()=>({confirmLeave}));
 useEffect(()=>{const warn=e=>{if(dirty||busy||formBusy){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty,busy,formBusy]);
 const values=verificationValues(client,{...draft,attempts:round.attempts},index);
 const set=(key,value)=>setDraft(d=>({...d,[key]:value}));
 const input=(key,label,type='text')=><label className="input">{label}<input type={type} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} value={draft[key]||''} onChange={e=>set(key,e.target.value)}/></label>;
 const files=(record.attachments||[]).filter(f=>f.blobKey&&!f.unsignedDraft&&!(record.followups||[]).some((r,i)=>i!==index&&r.file===f.name));
 const upload=async file=>{if(!file)return;setBusy(true);setError('');let id,committed=false;try{validateFile(file);id=crypto.randomUUID();await fileStore('put',id,file);const entry={id,blobKey:id,name:id+'-'+file.name,title:`Follow-up ${index+1} evidence`,kind:'Other Documents',size:file.size,mime:file.type,uploadedAt:new Date().toISOString()};onChange(r=>({...r,attachments:[...(r.attachments||[]),entry]}));committed=true;set('file',entry.name)}catch(e){if(id&&!committed)await fileStore('delete',id).catch(()=>{});setError(e.message)}finally{setBusy(false)}};
 const save=()=>{try{if(JSON.stringify(attempt)!==attemptBaseline)throw Error('Add the contact attempt or discard it before saving this Follow-up.');const next=saveRound(record,index,{...draft,verificationFields:values});onChange(()=>next);setBaseline(followupDraftSnapshot(draft));leaving.current=!workspace;onClose()}catch(e){setError(e.message)}};
 const close=()=>{if(confirmLeave()){leaving.current=true;onClose()}};
 return <div className={workspace?"support-form-layout followup-workspace":fullPage?"followup-page":"appointment-overlay"}><aside className={fullPage?"appointment-panel followup-page-content":"appointment-panel"} role={fullPage?undefined:"dialog"} aria-modal={fullPage?undefined:true} aria-label={`Follow-up ${index+1}`}><header><div><small>{client.name} · {record.form} Case · {record.applicationNumber||record.id}</small><h2>Follow-up {index+1} · {quarterLabel(record,index)}</h2><p>{roundStatus(round)}</p></div>{!workspace&&<button className="btn secondary" aria-label={fullPage?"Back from Follow-up":"Close Follow-up"} disabled={busy||formBusy} onClick={close}>{fullPage?"Back":"×"}</button>}</header>
 {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 {previous&&<details><summary>Previous Follow-up — reference only</summary><p>{previous.date||'No completed date'} · {previous.employment||'Unknown'}</p><p>{previous.employer||'—'} · {previous.position||'—'}</p><p>{previous.note||'No notes'}</p></details>}
 <button className="btn primary" disabled={busy||formBusy} onClick={()=>setVerification(v=>!v)}>{verification?'Hide Verification Form':'Open Verification Form'}</button>{verification&&<VerificationForm record={record} index={index} values={values} onFieldChange={(key,value)=>setDraft(d=>changeVerification(d,key,value))} onChange={onChange} onBusyChange={setFormBusy} onClose={()=>setVerification(false)}/>}
 <h3>This round</h3>{input('date','Completed date','date')}<label className="input">Employment status<select value={draft.employment} onChange={e=>set('employment',e.target.value)}>{EMPLOYMENT.map(x=><option key={x}>{x}</option>)}</select></label>
 {draft.employment==='Employed'&&<>{input('employer','Employer (optional)')}{input('position','Position (optional)')}{input('hourlyWage','Hourly wage (optional)','number')}{input('weeklyHours','Weekly hours (optional)','number')}</>}
 <label className="input">Notes (optional)<textarea value={draft.note||''} onChange={e=>set('note',e.target.value)}/></label>
 <label className="input">Case file<select value={draft.file||''} onChange={e=>set('file',e.target.value)}><option value="">No file — save as draft</option>{draft.file&&!files.some(f=>f.name===draft.file)&&<option value={draft.file}>Previously linked file</option>}{files.map(f=><option key={f.id||f.name} value={f.name}>{documentTitle(f)}</option>)}</select></label><label className="input">Upload this round's file<input type="file" disabled={busy||formBusy} onChange={e=>upload(e.target.files?.[0])}/></label>
 {input('nextContactDate','Next contact date (adds to calendar)','date')}<p>A completed date and a file complete this round. Contact attempts alone do not complete it.</p><button className="btn primary" disabled={busy||formBusy} onClick={save}>Save Follow-up</button>
 <h3>Contact attempts</h3><label className="input">Contact date<input type="date" value={attempt.date} onChange={e=>setAttempt(a=>({...a,date:e.target.value}))}/></label>{[['method','Method',METHODS],['result','Result',RESULTS]].map(([key,label,options])=><label className="input" key={key}>{label}<select value={attempt[key]} onChange={e=>setAttempt(a=>({...a,[key]:e.target.value}))}>{options.map(x=><option key={x}>{x}</option>)}</select></label>)}<label className="input">Short note<input value={attempt.note} onChange={e=>setAttempt(a=>({...a,note:e.target.value}))}/></label><button className="btn secondary" disabled={busy||formBusy} onClick={()=>{try{const next=addAttempt(record,index,attempt);onChange(()=>next);const empty=emptyAttempt();setAttempt(empty);setAttemptBaseline(JSON.stringify(empty));setError('');setNotice('Contact attempt saved. This does not complete the round.')}catch(e){setError(e.message)}}}>Add Contact Attempt</button>{JSON.stringify(attempt)!==attemptBaseline&&<button className="btn" onClick={()=>{if(window.confirm('Discard this unsaved contact attempt?')){const empty=emptyAttempt();setAttempt(empty);setAttemptBaseline(JSON.stringify(empty))}}}>Discard Contact Attempt</button>}
 {[...(round.attempts||[])].reverse().map(a=><p key={a.id}>{a.date} · {a.method} · {a.result}{a.note?' · '+a.note:''}</p>)}
 <details><summary>Change history</summary>{[...(round.history||[])].reverse().map((h,i)=><div key={i}><p>{new Date(h.at).toLocaleString()} · {h.action}</p>{Object.keys(h.after||{}).filter(k=>!['attempts','history','verificationFields','verificationPdfs'].includes(k)&&h.before?.[k]!==h.after[k]).map(k=><p key={k}>{k==='file'?'File':k}: {k==='file'?(h.before?.file?'Attached':'None'):(h.before?.[k]||'—')} → {k==='file'?(h.after.file?'Attached':'None'):(h.after[k]||'—')}</p>)}</div>)}</details>
 </aside>{workspace&&<SupportPdfPreview kind="followup" schema={followupSchema} values={values} title="Follow-up PDF"/>}</div>;
});
export default FollowupPanel;
