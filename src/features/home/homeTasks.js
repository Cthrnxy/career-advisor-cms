import {workdayTasks} from '../calendar/workdayModel.js';
import {dateKey} from '../calendar/calendarModel.js';
import {activityRequirements,exitEvidence,exitFileKey,validDate} from '../case/activityExit.js';
import {firstIncompleteFollowup} from '../../caseWorkflow.js';
export function exitMissing(record){
 const draft=record.exitDraft||{};
 return [...activityRequirements(record),...(!validDate(draft.date)?['Exit date']:[]),...(!draft.outcome?['Outcome']:[]),...(draft.outcome==='Other'&&!draft.note?.trim()?['Outcome note']:[]),...(!exitEvidence(record).some(f=>exitFileKey(f)===draft.evidenceRef)?['Exit evidence']:[]),...(!['EV','Paystub','Employer Signature'].includes(draft.evidenceType)?['Evidence type']:[]),...(!draft.evidenceConfirmed?['Confirm evidence']:[])];
}
export function homepageTasks(clients,today=dateKey()){
 return workdayTasks(clients).filter(t=>!t.completed).flatMap(task=>{
 const record=task.record,follow=task.taskKey.startsWith('followup-');
 // Contact reattempt dates stay in Workday. Home shows only the current quarterly obligation.
 if(follow&&Number(task.taskKey.slice(9))!==firstIncompleteFollowup(record))return [];
 const type=task.legacy?'Task':follow?'Follow-up':task.taskKey.startsWith('activity-')?'Activity':task.workflow?'Enrollment':task.taskKey==='prepare'?'Enrollment':'Exit';
 const date=follow?task.dueDate:task.date;
 const group=!date?'Unscheduled':date<today?'Overdue':date===today?'Today':'Future';
 return [{...task,type,date,group,label:type==='Exit'&&record.exitDraft?'Continue Exit':task.label,missing:type==='Exit'&&record.exitDraft?exitMissing(record):[]}];
 }).sort((a,b)=>['Overdue','Today','Future','Unscheduled'].indexOf(a.group)-['Overdue','Today','Future','Unscheduled'].indexOf(b.group)||(a.date||'').localeCompare(b.date||'')||a.name.localeCompare(b.name));
}
export function filterHomeTasks(tasks,view='Due',type='All'){
 return tasks.filter(t=>(type==='All'||t.type===type)&&(view==='All'||(view==='Due'?['Overdue','Today'].includes(t.group):t.group===view)));
}
export function exportAge(value,today=dateKey()){
 const date=String(value||'').slice(0,10);if(!validDate(date))return null;
 return Math.max(0,Math.round((Date.parse(today+'T12:00:00Z')-Date.parse(date+'T12:00:00Z'))/86400000));
}
