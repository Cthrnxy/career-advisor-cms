import {validDate} from '../case/dates.js';
import {effectiveWorkflow,syncActivityDates} from './workflowState.js';
const day=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const months=(s,n)=>{const d=new Date(s+'T12:00:00Z'),date=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(date,last));return d.toISOString().slice(0,10)};
export function workflowCandidates(clients){return clients.flatMap(c=>(c.cases||[]).flatMap(r=>{
 const w=effectiveWorkflow(r);if((!r.workflow&&!r.enrolled)||r.exit?.date)return [];
 const specs=w.stage==='Registered'?[['registered_checkin','Registration check-in',w.registeredOn,14]]:w.stage==='Submitted'?[['approval_check_29','Check WFC approval — day 29',r.enrollmentDate,29],['approval_check_30','Check WFC approval — day 30',r.enrollmentDate,30]]:w.stage==='Enrolled'&&validDate(w.approvedOn)?[['job_progress','Check job-search progress',w.jobSearchOn,14],['job_activity','Add job-search activity',w.jobSearchOn,0]]:[];
 return specs.filter(s=>validDate(s[2])).flatMap(([kind,label,source,offset])=>{
 const last=(r.workflowActions||[]).filter(a=>a.kind===kind&&a.status==='completed').sort((a,b)=>b.date.localeCompare(a.date))[0];
 const anchor=!kind.startsWith('approval')&&last&&last.date>source?last.date:source;
 const expectedKey=`workflow:${kind}:${kind.startsWith('approval')?'once':last?.id||source}`;
 const retained=Object.keys(r.taskSchedule||{}).find(key=>key.startsWith(`workflow:${kind}:`)&&r.taskSchedule[key]&&!(r.workflowActions||[]).some(a=>a.taskKey===key));
 const taskKey=retained||expectedKey;
 const state=(r.workflowActions||[]).find(a=>a.taskKey===taskKey);if(state)return [];
 const deadline=offset?day(anchor,offset):months(anchor,2);
 return [{id:r.id,clientId:c.id,record:r,name:c.name,kind,taskKey,key:`${c.id}:${r.id}:${taskKey}`,label,workflow:true,needsReview:taskKey!==expectedKey||!!r.taskDateReviews?.[taskKey],sourceDate:source,deadline:kind.startsWith('approval')?deadline:null,earliest:kind.startsWith('approval')?w.submittedOn:w.stage==='Enrolled'?w.approvedOn:w.registeredOn,dueDate:deadline,date:r.taskSchedule?.[taskKey]||null,type:'Enrollment / Exit',completed:false}];
 });
}))}
export function allocateWorkflowTasks(clients,isBusiness){
 const candidates=workflowCandidates(clients),active=new Set(candidates.map(t=>t.key));
 const occupancy=new Map();for(const c of clients)for(const r of c.cases||[]){for(const [key,date] of Object.entries(r.taskSchedule||{}))if(date&&(!key.startsWith('workflow:')||active.has(`${c.id}:${r.id}:${key}`)||(r.workflowActions||[]).some(a=>a.taskKey===key&&a.status==='completed')))occupancy.set(date,(occupancy.get(date)||0)+1);for(const a of r.workflowActions||[])if(a.status==='completed'&&!r.taskSchedule?.[a.taskKey]){const date=a.plannedDate||a.date;occupancy.set(date,(occupancy.get(date)||0)+1)}}
 return candidates.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.key.localeCompare(b.key)).map(t=>{if(t.date)return {...t,needsReview:t.needsReview||(!!t.deadline&&t.date>t.deadline)||!isBusiness(t.date)};let date=t.dueDate,step=t.deadline?-1:1;for(let i=0;i<730;i++,date=day(date,step)){if(t.earliest&&date<t.earliest)break;if(isBusiness(date)&&(occupancy.get(date)||0)<5){occupancy.set(date,(occupancy.get(date)||0)+1);return {...t,date,dueDate:date}}}return {...t,date:null,needsReview:true}});
}
export function recordWorkflowAction(record,task,{date,note,status='completed'}){
 if(!validDate(date)||date>new Date().toLocaleDateString('en-CA')||!note?.trim())throw Error('Enter an actual action date and short note.');
 if(task.earliest&&date<task.earliest)throw Error('Action date cannot precede this workflow.');
 if(!['completed','dismissed'].includes(status))throw Error('Invalid action status.');
 if((record.workflowActions||[]).some(a=>a.taskKey===task.taskKey))throw Error('This task already has a recorded action.');
 if(!workflowCandidates([{id:'owner',cases:[record]}]).some(t=>t.taskKey===task.taskKey))throw Error('This task is no longer pending.');
 const action={id:crypto.randomUUID(),taskKey:task.taskKey,kind:task.kind,date,note:note.trim(),status,plannedDate:task.date,at:new Date().toISOString()};
 const next=task.kind==='job_activity'&&status==='completed'?syncActivityDates(record):record;
 return syncActivityDates({...next,workflowActions:[...(record.workflowActions||[]),action],activities:task.kind==='job_activity'&&status==='completed'?[...(next.activities||[]),{id:action.id,workflowActionId:action.id,type:'Job Searching',date,note:note.trim()}]:next.activities});
}
export function validateWorkflow(w,record){
 if(!['Registered','Submitted','Enrolled'].includes(w.stage))throw Error('Choose a workflow stage.');
 if(w.stage==='Enrolled'&&!record.enrolled)throw Error('A government Application Number is required to mark this Case Enrolled.');
 if(record.enrolled&&w.stage!=='Enrolled')throw Error('An Enrolled Case must retain its enrolled workflow stage.');
 const keys=['registeredOn',...(w.stage!=='Registered'?['submittedOn']:[])];
 for(const k of keys)if(!validDate(w[k]))throw Error('Complete required workflow dates: '+keys.join(', '));
 if(w.stage==='Submitted'&&!validDate(record.enrollmentDate))throw Error('Enter the enrollment date in Case Summary; approval checks use that date.');
 for(const k of ['submittedOn','approvedOn','iepOn','jobSearchOn','trainingOn'])if(w[k]&&!validDate(w[k]))throw Error('Enter a valid workflow date.');
 if(['registeredOn','submittedOn','approvedOn','iepOn','jobSearchOn','trainingOn'].some(k=>w[k]&&w[k]>new Date().toLocaleDateString('en-CA')))throw Error('Actual workflow dates cannot be in the future.');
 if(['submittedOn','approvedOn','iepOn','jobSearchOn','trainingOn'].some(k=>w[k]&&w[k]<w.registeredOn))throw Error('Workflow dates cannot precede registration.');
 if(w.approvedOn&&w.submittedOn&&w.approvedOn<w.submittedOn)throw Error('Approval cannot precede submission.');
 if(w.stage==='Enrolled'&&['iepOn','jobSearchOn','trainingOn'].some(k=>w[k]&&w[k]<w.approvedOn))throw Error('Activities must be on or after approval.');
 return w;
}
