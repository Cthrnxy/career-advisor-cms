export const EXIT_OUTCOMES=['Job Found','Training or Education','Unable to Contact','Other'];
export {validDate} from './dates.js';
import {validDate} from './dates.js';
import {workflowCandidates} from '../calendar/workflowTasks.js';
import {activityRows,effectiveWorkflow,syncActivityDates} from '../calendar/workflowState.js';
export function activityRequirements(record){
 if(String(record.form)==='501'){const w=effectiveWorkflow(record);return [...(!validDate(w.approvedOn)?['Record government approval']:[]),...(!validDate(w.iepOn)?['Record completed IEP']:[]),...(!validDate(w.jobSearchOn)?['Record completed Job Search']:[]),...(['HCA','HOSP','ITA'].includes(record.program)&&!validDate(w.trainingOn)?['Record completed training']:[])];}
 if(String(record.form)!=='201')return [];
 const done=activityRows(record).filter(a=>validDate(a.date));
 return [...(done.some(a=>a.type==='IEP')?[]:['Complete IEP']),...(done.filter(a=>a.type==='Job Searching').length>=2?[]:['Complete two Job Searching activities'])];
}
export function activityTasks(record){
 if(!record.enrolled||record.exit?.date)return [];
 const done=activityRows(record).filter(a=>validDate(a.date));
 return ['IEP','Job Searching'].filter(type=>!done.some(a=>a.type===type)).map(type=>({key:type==='IEP'?'activity-iep':'activity-job-search',type}));
}
export function editActivity(record,index,activity){
 if(activity&&(!validDate(activity.date)||!activity.type?.trim()))throw Error('Activity type and a valid completed date are required.');
 const linkedRecord=syncActivityDates(record);
 const activities=[...linkedRecord.activities];
 const previous=index===null?null:activities[index];
 if(activity&&activity.date>new Date().toLocaleDateString('en-CA'))throw Error('Completed activity date cannot be in the future.');
 const earliest=record.workflow?.approvedOn||record.workflow?.registeredOn;
 if(activity&&earliest&&activity.date<earliest)throw Error('Activity cannot precede the recorded approval or registration date.');
 if(index===null){activities.push({...activity,id:crypto.randomUUID()});}
 else {if(!activities[index])throw Error('Activity no longer exists.');if(activity)activities[index]={...activities[index],...activity};else activities.splice(index,1);}
 const at=new Date().toISOString();
 const linked=(record.workflowActions||[]).find(a=>a.id===previous?.workflowActionId||a.id===previous?.id);
 let workflowActions=(record.workflowActions||[]).flatMap(a=>a!==linked?[a]:activity?.type==='Job Searching'?[{...a,date:activity.date,note:activity.note||'',updatedAt:at}]:[]);
 if(index===null&&activity?.type==='Job Searching'){
  const task=workflowCandidates([{id:'owner',cases:[record]}]).find(t=>t.kind==='job_activity');
  if(task&&activity.date>task.sourceDate){const added=activities.at(-1);added.workflowActionId=added.id;workflowActions.push({id:added.id,taskKey:task.taskKey,kind:task.kind,date:added.date,note:added.note||'',status:'completed',plannedDate:task.date,at,source:'Activity Records'});}
 }
 const next=syncActivityDates({...linkedRecord,activities,activityDatesLinked:true,workflowActions,
 activityHistory:[...(record.activityHistory||[]),{at,action:index===null?'Added':activity?'Edited':'Deleted',before:previous,after:activity?activities[index===null?activities.length-1:index]:null}],
 workflowHistory:linked?[...(record.workflowHistory||[]),{at,action:activity?.type==='Job Searching'?'Activity action corrected':'Activity action reopened',before:linked,after:workflowActions.find(a=>a.id===linked.id)||null}]:record.workflowHistory});
 if(record.exit?.date&&activityRequirements(next).length)throw Error('This change would invalidate the Exit requirements. Reopen Exit first.');
 return next;
}
export const exitFileKey=file=>file.id||file.blobKey||file.name;
export function exitEvidence(record){return [...(record.attachments||[]),record.signatureFiles?.['Employer Signature']].filter(f=>f?.blobKey&&!f.unsignedDraft);}
export function saveExitRecord(record,draft,complete=false,now=new Date().toISOString()){
 if(!complete)return {...record,exitDraft:{...draft}};
 if(!record.enrolled)throw Error('Enroll this Case before completing Exit.');
 const missing=activityRequirements(record);if(missing.length)throw Error(missing.join('. '));
 if(!validDate(draft.date))throw Error('Enter a valid Exit date.');
 if(!EXIT_OUTCOMES.includes(draft.outcome))throw Error('Select an Exit outcome.');
 if(draft.outcome==='Other'&&!draft.note?.trim())throw Error('Describe the Other outcome.');
 const file=exitEvidence(record).find(f=>exitFileKey(f)===draft.evidenceRef);
 if(!file||!draft.evidenceConfirmed)throw Error('Select evidence and confirm it can be used for this Exit.');
 if(!['EV','Paystub','Employer Signature'].includes(draft.evidenceType))throw Error('Identify the Exit evidence type.');
 const previous=record.exit||null,exit={...draft,evidence:file.name,completedAt:previous?.completedAt||now,updatedAt:now};
 const changed=!!previous?.date&&previous.date!==exit.date;
 return {...record,exit,exitDraft:null,followupNeedsReview:record.followupNeedsReview||changed,exitHistory:[...(record.exitHistory||[]),{at:now,action:previous?.date?'Updated':'Completed',before:previous,after:exit}]};
}
export function reopenExit(record,now=new Date().toISOString()){
 if(!record.exit?.date)return record;
 return {...record,exitDraft:{...record.exit,evidenceConfirmed:false},exit:null,followupNeedsReview:true,exitHistory:[...(record.exitHistory||[]),{at:now,action:'Reopened',before:record.exit,after:null}]};
}
