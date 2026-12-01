import {validDate} from '../case/activityExit.js';
import {addDays} from './workdayModel.js';
export const minutes=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value||'')?Number(value.slice(0,2))*60+Number(value.slice(3)):null;
export function defaultEnd(date,time){const start=minutes(time);if(start===null)return {endTime:'',endDate:date};const total=start+30;return {endTime:`${String(Math.floor(total%1440/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`,endDate:total>=1440?addDays(date,1):date}}
export function validateEvent(draft,kind,clients=[]){
 if(!validDate(draft.date))return 'Choose a valid date.';
 if(kind==='Appointment'&&!clients.some(c=>c.id===draft.clientId))return 'Select a client.';
 if(kind==='Task'&&!draft.title?.trim())return 'Enter a task title.';
 if(draft.time){if(minutes(draft.time)===null||minutes(draft.endTime)===null||!validDate(draft.endDate))return 'Enter a valid start and end time.';if(`${draft.endDate}T${draft.endTime}`<=`${draft.date}T${draft.time}`)return 'End must be after start.'}
 return '';
}
export function eventTitle(event){return event.type==='Appointment'?`${event.name}${event.label?' · '+event.label:''}`:event.label||event.title||'Task'}
export function timelineItems(events,date,excludeKey){return events.filter(e=>e.key!==excludeKey&&!e.completed).flatMap(e=>{
 const start=e.date||e.dueDate;if(!start)return [];
 const endDate=e.endDate||start;
 if(!e.time)return start===date?[{...e,startMinute:null,endMinute:null}]:[];
 if(start>date||endDate<date)return [];
 const from=start===date?minutes(e.time):0,to=endDate===date?(minutes(e.endTime)??Math.min(1440,(minutes(e.time)||0)+30)):1440;
 return to>from?[{...e,startMinute:from,endMinute:to}]:[];
})}

export function selectedTimeRange(date,anchor,current){
 const snap=value=>Math.max(0,Math.min(1440,Math.round(value/15)*15));
 const first=snap(anchor),last=snap(current);
 const start=Math.min(1425,Math.min(first,last));
 const end=Math.min(1440,Math.max(start+15,first,last));
 const clock=value=>`${String(Math.floor(value%1440/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
 return {time:clock(start),endTime:clock(end),endDate:end===1440?addDays(date,1):date};
}

export function eventTimeRange(event){
 if(!event.time)return '';
 const fallback=defaultEnd(event.date,event.time);
 const end=event.endTime||fallback.endTime,endDate=event.endDate||(event.endTime?event.date:fallback.endDate);
 return `${event.time}–${endDate&&endDate!==event.date?endDate+' ':''}${end}`;
}
