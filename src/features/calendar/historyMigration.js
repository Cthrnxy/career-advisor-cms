import {validDate} from '../case/activityExit.js';
const snapshot=r=>structuredClone({taskSchedule:r.taskSchedule||{},taskHistory:r.taskHistory||[],workflowActions:r.workflowActions||[],activities:r.activities||[],followups:r.followups||[],workflow:r.workflow||null});
export function migrateWorkdayHistory(clients,at=new Date().toISOString()){
 return clients.map(c=>({...c,cases:(c.cases||[]).map(r=>{if(r.workdayMigration?.version===1)return r;const before=snapshot(r),reviews=[];
  if(!r.workflow&&!r.exit?.date)reviews.push({id:'workflow-anchor',reason:'Confirm actual registration, submission and approval dates before enabling lifecycle tasks.',status:'pending'});
  for(const [key,date] of Object.entries(r.taskSchedule||{}))if(date&&!validDate(date))reviews.push({id:'schedule:'+key,reason:'Old planned date could not be read. Original value retained: '+date,status:'pending'});
  (r.followups||[]).forEach((f,i)=>{if((f.date||f.note||f.file)&&!validDate(r.exit?.date))reviews.push({id:'quarter:'+i,reason:`Confirm Exit date and reporting quarter for Follow-up ${i+1}.`,status:'pending'})});
  return {...r,workdayMigration:{version:1,at,before,reviews},taskHistory:[...(r.taskHistory||[]),{at,action:'History migrated',taskKey:'migration',detail:'Existing dates, completed actions, dismissed actions and follow-up evidence retained.'}]};})}));
}
export function retainHistoricalTask(record,row,reason,at=new Date().toISOString()){
 if(!reason.trim())throw Error('Add a reason for linking this history to the Case.');
 if(!row.id||!row.kind||!['pending','completed','dismissed','cancelled','superseded'].includes(row.status))throw Error('Task history needs an ID, kind and supported status.');
 if((record.legacyWorkTasks||[]).some(x=>x.sourceId===String(row.id)))throw Error('This historical task has already been imported into this Case.');
 return {...record,legacyWorkTasks:[...(record.legacyWorkTasks||[]),{id:crypto.randomUUID(),sourceId:String(row.id),title:row.title||row.kind,status:row.status,date:row.due_date||'',completedOn:row.completed_on||'',kind:row.kind,staffOverride:!!row.staff_override,raw:structuredClone(row),importedAt:at,reason,review:'pending'}],taskHistory:[...(record.taskHistory||[]),{at,taskKey:'legacy:'+row.id,action:'Imported historical task',detail:reason}]};
}
export function resolveHistoryReview(record,id,reason,action='retain',at=new Date().toISOString()){
 if(!reason.trim())throw Error('Record the reason for this decision.');
 return {...record,workdayMigration:{...record.workdayMigration,reviews:(record.workdayMigration?.reviews||[]).map(r=>r.id===id?{...r,status:action==='defer'?'pending':'retained',reason:r.reason,resolution:reason,resolvedAt:action==='defer'?null:at}:r)},legacyWorkTasks:(record.legacyWorkTasks||[]).map(t=>t.id===id?{...t,review:action==='defer'?'pending':'retained',resolution:reason}:t),taskHistory:[...(record.taskHistory||[]),{at,taskKey:'migration',action:action==='defer'?'Deferred history review':'Retained historical record',detail:reason}]};
}

export function reconcileWorkdayDates(before,after,candidates,at=new Date().toISOString()){
 const old=candidates([{id:'owner',cases:[before]}]),next=candidates([{id:'owner',cases:[after]}]);
 let history=[...(after.taskHistory||[])],reviews={...after.taskDateReviews};
 for(const task of next){const previous=old.find(t=>t.kind===task.kind);if(!previous||previous.dueDate===task.dueDate)continue;
  const retained=after.taskSchedule?.[task.taskKey];history.push({at,taskKey:task.taskKey,action:retained?'Anchor changed — staff date retained':'Automatic due date updated',from:previous.dueDate,to:task.dueDate,detail:retained?`Retained ${retained}; review proposed ${task.dueDate}.`:'Date recalculated from the corrected workflow anchor.'});
  if(retained)reviews[task.taskKey]={from:previous.dueDate,proposed:task.dueDate,retained,at};
 }
 return {...after,taskHistory:history,taskDateReviews:reviews};
}
