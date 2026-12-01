import {workdayTasks,rescheduleWorkday} from './workdayModel.js';
import {followupCount,isFollowupComplete} from '../../caseWorkflow.js';
const matching=(task,entry)=>{
 if(['registered_checkin','job_progress','job_activity'].includes(entry.kind))return task.kind===entry.kind;
 if(entry.kind==='approval_check'){const day=String(entry.raw?.source_id||'').match(/(29|30)$/)?.[1];return task.kind?.startsWith('approval_check_')&&(!day||task.kind.endsWith(day));}
 if(entry.kind==='enrolled_followup')return task.taskKey==='review'||task.kind==='job_progress';
 if(entry.kind==='exit_quarter'){const quarter=Number(String(entry.raw?.source_id||'').match(/quarter:(\d+)$/)?.[1]);return task.taskKey===`followup-${quarter-1}`;}
 return false;
};
function prospective(clients,clientId,caseId,entry,date){
 if(entry.kind!=='exit_quarter')return clients;
 const quarter=Number(String(entry.raw?.source_id||'').match(/quarter:(\d+)$/)?.[1]);
 return clients.map(c=>c.id!==clientId?c:{...c,cases:c.cases.map(r=>{if(r.id!==caseId||!Number.isInteger(quarter)||quarter<1||quarter>followupCount(r)||isFollowupComplete(r.followups?.[quarter-1]))return r;return {...r,taskSchedule:{...r.taskSchedule,[`followup-${quarter-1}`]:date}}})});
}
export function historyActivationTargets(clients,clientId,caseId,entry,date){
 return workdayTasks(prospective(clients,clientId,caseId,entry,date)).filter(t=>t.clientId===clientId&&t.id===caseId&&!t.completed&&matching(t,entry));
}
export function activateHistoricalTask(clients,{clientId,caseId,legacyId,taskKey,date,reason},at=new Date().toISOString()){
 const record=clients.find(c=>c.id===clientId)?.cases.find(r=>r.id===caseId),entry=record?.legacyWorkTasks?.find(t=>t.id===legacyId);
 if(!entry||entry.status!=='pending'||entry.activation)throw Error('Only an unactivated pending historical task can be enabled.');
 if(!reason?.trim())throw Error('Record why this historical task belongs to the selected active task.');
 if(!date)throw Error('Confirm a planned work date.');
 const independent=entry.kind==='manual'&&taskKey===`legacy:${legacyId}`;
 if(!independent&&!historyActivationTargets(clients,clientId,caseId,entry,date).some(t=>t.taskKey===taskKey))throw Error('No matching pending task. Confirm the Case stage, workflow dates or Follow-up quarter first.');
 if((record.legacyWorkTasks||[]).some(t=>t.activation?.taskKey===taskKey))throw Error('Another historical task already links to this active task.');
 const activation={taskKey,date,at,reason:reason.trim(),status:'pending',independent};
 const next={...record,legacyWorkTasks:record.legacyWorkTasks.map(t=>t.id===legacyId?{...t,review:'activated',activation}:t)};
 let updated=prospective(clients.map(c=>c.id!==clientId?c:{...c,cases:c.cases.map(r=>r.id===caseId?next:r)}),clientId,caseId,entry,date);
 const task=workdayTasks(updated).find(t=>t.clientId===clientId&&t.id===caseId&&t.taskKey===taskKey&&!t.completed);
 if(!task)throw Error('This task is no longer pending.');
 const scheduled=rescheduleWorkday(updated,task,date,at);
 return {...scheduled,taskHistory:[...(scheduled.taskHistory||[]),{at,taskKey,action:'Historical pending task activated',detail:reason.trim(),sourceId:entry.sourceId}]};
}
