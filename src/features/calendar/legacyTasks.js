import {validDate} from '../case/dates.js';
export function legacyReminderTasks(clients){return clients.flatMap(c=>(c.cases||[]).flatMap(r=>(r.legacyWorkTasks||[]).filter(t=>t.activation?.independent&&t.activation.status!=='dismissed').map(t=>{const taskKey=`legacy:${t.id}`;return {id:r.id,clientId:c.id,record:r,name:c.name,taskKey,key:`${c.id}:${r.id}:${taskKey}`,label:t.title,type:'Task',legacy:true,legacyId:t.id,date:r.taskSchedule?.[taskKey]||null,completed:t.activation.status==='completed',completedDate:t.activation.completedDate||null}})))}
export function recordLegacyAction(record,id,{date,note,status},at=new Date().toISOString()){
 const entry=record.legacyWorkTasks?.find(t=>t.id===id);if(!entry?.activation?.independent||entry.activation.status!=='pending')throw Error('This imported reminder is no longer pending.');
 if(!validDate(date)||date>new Date().toLocaleDateString('en-CA')||!note?.trim()||!['completed','dismissed'].includes(status))throw Error('Enter an actual date and a short note.');
 const taskKey=`legacy:${id}`;
 return {...record,legacyWorkTasks:record.legacyWorkTasks.map(t=>t.id===id?{...t,activation:{...t.activation,status,completedDate:date,note:note.trim(),updatedAt:at}}:t),taskSchedule:{...record.taskSchedule,...(status==='dismissed'?{[taskKey]:null}:{})},taskHistory:[...(record.taskHistory||[]),{at,taskKey,action:`Imported reminder ${status}`,detail:note.trim(),actualDate:date}]};
}
export function reopenLegacyReminder(record,id,reason,at=new Date().toISOString()){
 const entry=record.legacyWorkTasks?.find(t=>t.id===id);
 if(!entry?.activation?.independent||!['completed','dismissed'].includes(entry.activation.status))throw Error('Choose a completed or dismissed imported reminder.');
 if(!reason?.trim())throw Error('Enter a reason for reopening this reminder.');
 if(record.hold)throw Error('This Case is on hold.');
 const key=`legacy:${id}`;
 return {...record,legacyWorkTasks:record.legacyWorkTasks.map(t=>t.id===id?{...t,activation:{...t.activation,status:'pending',completedDate:null,note:'',updatedAt:at}}:t),taskSchedule:{...record.taskSchedule,[key]:null},taskHistory:[...(record.taskHistory||[]),{at,taskKey:key,action:'Imported reminder reopened',detail:reason.trim(),before:structuredClone(entry.activation),previousWorkDate:record.taskSchedule?.[key]||null}]};
}
