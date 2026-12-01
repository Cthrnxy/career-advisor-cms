import {validDate} from '../case/dates.js';
// Retain dates recorded before Activity became the shared source of completion dates.
export function activityRows(record){
 const rows=[...(record.activities||[])];
 for(const a of record.workflowActions||[])if(a.kind==='job_activity'&&a.status==='completed'&&validDate(a.date)&&!rows.some(r=>r.id===a.id||r.workflowActionId===a.id))rows.push({id:a.id,workflowActionId:a.id,type:'Job Searching',date:a.date,note:a.note||'',source:'Workday action'});
 if(!record.activityDatesLinked)for(const [key,type] of [['iepOn','IEP'],['jobSearchOn','Job Searching']]){
  const date=record.workflow?.[key];
  if(validDate(date)&&!rows.some(a=>a.type===type&&validDate(a.date)))rows.push({id:`workflow-legacy:${key}`,type,date,note:'',source:'Previous workflow date'});
 }
 return rows;
}
export function activityDates(record){
 const rows=activityRows(record).filter(a=>validDate(a.date));
 const dates=type=>rows.filter(a=>a.type===type).map(a=>a.date).sort();
 return {iepOn:dates('IEP')[0]||'',jobSearchOn:dates('Job Searching').at(-1)||''};
}
export function effectiveWorkflow(record){
 return {...record.workflow,...activityDates(record),stage:record.enrolled?'Enrolled':record.workflow?.stage||'Registered'};
}
export function syncActivityDates(record){
 const next={...record,activities:activityRows(record),activityDatesLinked:true,...(!record.activityDatesLinked?{activityDateMigration:{at:new Date().toISOString(),before:{iepOn:record.workflow?.iepOn||'',jobSearchOn:record.workflow?.jobSearchOn||''}}}:{})};
 return {...next,...(record.workflow?{workflow:{...record.workflow,...activityDates(next)}}:{})};
}
