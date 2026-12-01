import {legacyReminderTasks} from './legacyTasks.js';
import {allocateWorkflowTasks} from './workflowTasks.js';
import {calendarTasks,dateKey,listAppointments} from './calendarModel.js';
import {validDate} from '../case/activityExit.js';
import {getFollowupQuarterStart,isFollowupComplete} from '../../caseWorkflow.js';
export const asDate=s=>new Date(s+'T12:00:00');
export const addDays=(s,n)=>{const d=asDate(s);d.setDate(d.getDate()+n);return dateKey(d)};
export const taskId=t=>`${t.clientId}:${t.id}:${t.taskKey}`;
export const taskType=t=>t.taskKey.startsWith('followup-')?'Follow-up':t.taskKey.startsWith('activity-')?'Activity':'Enrollment / Exit';
export function workdayTasks(clients){
 const pending=calendarTasks(clients).filter(t=>!t.record.workflow||t.record.exit?.date).map(t=>({...t,key:taskId(t),type:taskType(t),completed:false}));
 const completed=clients.flatMap(c=>(c.cases||[]).flatMap(r=>{
  const rows=[],base={id:r.id,clientId:c.id,record:r,name:c.name,completed:true};
  const push=(taskKey,label,doneDate,type)=>{if(validDate(doneDate))rows.push({...base,taskKey,label,type,completedDate:doneDate,date:r.taskSchedule?.[taskKey]||doneDate,key:`${c.id}:${r.id}:${taskKey}`})};
  if(r.enrolled)push('prepare','Prepare enrollment',r.enrollmentDate,'Enrollment / Exit');
  if(r.exit?.date)push('review','Review enrolled case',r.exit.date,'Enrollment / Exit');
  (r.followups||[]).forEach((f,i)=>{if(isFollowupComplete(f)){push(`followup-${i}`,`Follow-up ${i+1}`,f.date,'Follow-up');const t=rows.at(-1);if(t?.taskKey===`followup-${i}`){const start=getFollowupQuarterStart(r.exit?.date,i);if(start)t.dueDate=dateKey(start)}}});
  return rows;
 }));
 const automatic=allocateWorkflowTasks(clients,day=>![0,6].includes(asDate(day).getDay())&&!holidayName(day));
 const recorded=clients.flatMap(c=>(c.cases||[]).flatMap(r=>(r.workflowActions||[]).filter(a=>a.status==='completed').map(a=>({id:r.id,clientId:c.id,record:r,name:c.name,key:`${c.id}:${r.id}:${a.taskKey}`,taskKey:a.taskKey,label:a.kind.replaceAll('_',' '),type:'Enrollment / Exit',workflow:true,completed:true,date:a.plannedDate||a.date,completedDate:a.date}))));
 return [...pending,...completed,...automatic,...recorded,...legacyReminderTasks(clients)];
}
export function workdayEvents(clients,personalTasks=[]){return [...workdayTasks(clients),...listAppointments(clients).map(a=>({...a,key:`appointment:${a.clientId}:${a.id}`,type:'Appointment',label:a.title||a.reason||'Appointment',completed:!!a.completed})),...personalTasks.map(t=>({...t,key:`manual:${t.id}`,type:'Task',label:t.title,name:'',manual:true,completed:!!t.completed}))]}
export function eventsForDay(events,day){return events.filter(e=>e.date===day||e.dueDate===day).sort((a,b)=>(a.time||'').localeCompare(b.time||'')||a.name.localeCompare(b.name))}
export const isOverdue=(t,today=dateKey())=>!t.completed&&!!(t.dueDate||t.date)&&(t.dueDate||t.date)<today;
export function filterWorkday(events,{status='pending',type='All',scope='date',today=dateKey()}={}){return events.filter(e=>(type==='All'||e.type===type)&&(status==='all'||(status==='completed'?e.completed:!e.completed))&&(scope==='overdue'?isOverdue(e,today):scope==='unscheduled'?!e.date&&!e.dueDate:true))}
export function holidayName(iso){
 if(!validDate(iso))return '';
 const year=asDate(iso).getFullYear(),holidays={};
 const nth=(m,weekday,n)=>{const d=new Date(year,m-1,1,12);d.setDate(1+(weekday-d.getDay()+7)%7+7*(n-1));return dateKey(d)};
 for(const y of [year-1,year,year+1])for(const [m,day,name] of [[1,1,"New Year’s Day"],[6,19,'Juneteenth'],[7,4,'Independence Day'],[11,11,'Veterans Day'],[12,25,'Christmas Day']]){const d=new Date(y,m-1,day,12);if(d.getDay()===6)d.setDate(d.getDate()-1);else if(d.getDay()===0)d.setDate(d.getDate()+1);holidays[dateKey(d)]=name}
 for(const [m,w,n,name] of [[1,1,3,'Martin Luther King Jr. Day'],[2,1,3,"Washington’s Birthday"],[9,1,1,'Labor Day'],[10,1,2,'Columbus Day'],[11,4,4,'Thanksgiving Day']])holidays[nth(m,w,n)]=name;
 const memorial=new Date(year,5,0,12);memorial.setDate(memorial.getDate()-(memorial.getDay()+6)%7);holidays[dateKey(memorial)]='Memorial Day';
 return holidays[iso]||'';
}
export function quarterBounds(task){if(task.type!=='Follow-up')return null;const start=getFollowupQuarterStart(task.record.exit?.date,Number(task.taskKey.slice(9)));return start?{start:dateKey(start),end:dateKey(new Date(start.getFullYear(),start.getMonth()+3,1))}:null}
export function dayCapacity(clients,day,exclude){
 const keys=new Set(),workflow=workdayTasks(clients).filter(t=>t.workflow);
 const active=new Set(workflow.map(t=>t.key));
 for(const c of clients)for(const r of c.cases||[]){
  for(const [key,date] of Object.entries(r.taskSchedule||{})){const id=`${c.id}:${r.id}:${key}`;if(!key.startsWith('activity-')&&(!key.startsWith('workflow:')||active.has(id))&&date===day&&id!==exclude)keys.add(id)}
  (r.followups||[]).forEach((f,i)=>{const key=`followup-${i}`,id=`${c.id}:${r.id}:${key}`;const retained=(r.taskHistory||[]).filter(h=>h.taskKey===key).at(-1)?.to;const completedSlot=retained||f.date;if(!r.taskSchedule?.[key]&&isFollowupComplete(f)&&completedSlot===day&&id!==exclude)keys.add(id)});
 }
 for(const task of workflow)if(task.date===day&&task.key!==exclude)keys.add(task.key);
 return keys.size;
}
export function scheduleProblem(clients,task,day){
 if(!validDate(day))return 'Choose a valid date.';
 if(task.completed)return 'Completed tasks cannot be rescheduled.';
 if(task.deadline&&day>task.deadline)return 'Approval checks cannot move past the day-29/day-30 deadline.';
 if(task.earliest&&day<task.earliest)return 'Choose a date on or after the workflow start.';
 const bounds=quarterBounds(task);
 if(task.type==='Follow-up'&&!bounds)return 'Review the Exit date before scheduling.';
 if(bounds&&(day<bounds.start||day>=bounds.end))return 'Follow-up must stay within its assigned quarter.';
 if([0,6].includes(asDate(day).getDay()))return 'Choose a business day; this date is a weekend.';
 const holiday=holidayName(day);if(holiday)return `Observed holiday: ${holiday}. Choose another business day.`;
 if(dayCapacity(clients,day,task.key)>=5)return 'This day already has five automatic tasks.';
 return '';
}
export function suggestedDate(clients,task,start=dateKey()){
 const bounds=quarterBounds(task);let day=validDate(start)?start:dateKey(),step=1;
 if(task.deadline){if(day>task.deadline)day=task.deadline;step=-1}
 if(bounds){if(day<bounds.start)day=bounds.start;if(day>=bounds.end){day=addDays(bounds.end,-1);step=-1}}
 for(let i=0;i<730;i++,day=addDays(day,step)){if(bounds&&(day<bounds.start||day>=bounds.end))return null;if(!scheduleProblem(clients,task,day))return day}return null;
}
export function rescheduleWorkday(clients,task,day,at=new Date().toISOString()){
 const current=workdayTasks(clients).find(t=>t.key===task.key&&!t.completed);if(!current)throw Error('This task is no longer pending.');
 if(day){const problem=scheduleProblem(clients,current,day);if(problem)throw Error(problem)}
 return {...current.record,taskSchedule:{...current.record.taskSchedule,[task.taskKey]:day||null},taskDateReviews:{...current.record.taskDateReviews,[task.taskKey]:null},taskHistory:[...(current.record.taskHistory||[]),{taskKey:task.taskKey,at,action:day?'Rescheduled':'Moved to unscheduled',from:current.date||null,to:day||null}]};
}
export function taskHistory(task){
 const rows=(task.record.taskHistory||[]).filter(h=>h.taskKey===task.taskKey).map(h=>({...h,detail:h.detail||`${h.from||'Unscheduled'} → ${h.to||'Unscheduled'}`}));
 if(task.type==='Follow-up')for(const h of task.record.followups?.[Number(task.taskKey.slice(9))]?.history||[])rows.push({...h,detail:h.after?.date?`Recorded date: ${h.after.date}`:'Follow-up updated'});
 if(task.taskKey==='review')for(const h of task.record.exitHistory||[])rows.push({...h,detail:'Exit record updated'});
 if(task.completed)rows.push({at:task.completedDate,action:'Completed',detail:task.label});
 return rows.sort((a,b)=>b.at.localeCompare(a.at));
}
