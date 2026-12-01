import test from 'node:test';
import assert from 'node:assert/strict';
import {recordApplicationNumber} from '../src/features/case/enrollment.js';
import {editActivity,activityRequirements} from '../src/features/case/activityExit.js';
import {activityRows,effectiveWorkflow,syncActivityDates} from '../src/features/calendar/workflowState.js';
import {workflowCandidates,recordWorkflowAction,validateWorkflow} from '../src/features/calendar/workflowTasks.js';
import {workdayTasks,dayCapacity} from '../src/features/calendar/workdayModel.js';
import {reconcileWorkdayDates} from '../src/features/calendar/historyMigration.js';
const clients=r=>[{id:'c',name:'Client',cases:[r]}];
const submitted=()=>({id:'r',form:'201',exportedAt:'2026-01-02',enrollmentDate:'2026-01-02',workflow:{stage:'Submitted',registeredOn:'2026-01-01',submittedOn:'2026-01-03'},taskSchedule:{'workflow:approval_check_29:once':'2026-01-30','workflow:approval_check_30:once':'2026-02-02'}});
const enrolled=()=>({...recordApplicationNumber(submitted(),'GOV-123'),workflow:{stage:'Enrolled',registeredOn:'2026-01-01',submittedOn:'2026-01-03',approvedOn:'2026-01-05',iepOn:'2026-01-06',jobSearchOn:'2026-01-31'}});
const candidate=(r,kind='job_activity')=>workflowCandidates(clients(r)).find(t=>t.kind===kind);
test('Government number retires pending approval tasks, preserves completed history and never invents dates',()=>{
 const old=submitted();old.workflowActions=[{id:'done',taskKey:'workflow:approval_check_29:once',kind:'approval_check_29',status:'completed',date:'2026-01-30',note:'Checked'}];const snapshot=structuredClone(old);
 const next=recordApplicationNumber(old,' GOV-123 ');assert.deepEqual(old,snapshot);
 assert.equal(next.enrolled,true);assert.equal(next.workflow.stage,'Enrolled');assert.equal(next.applicationNumber,'GOV-123');
 assert.equal(next.workflow.approvedOn,undefined);assert.equal(next.workflow.jobSearchOn,undefined);
 assert.equal(next.taskSchedule['workflow:approval_check_30:once'],null);assert.equal(next.taskSchedule['workflow:approval_check_29:once'],'2026-01-30');
 assert.deepEqual(next.workflowActions,old.workflowActions);assert.equal(next.taskHistory.length,1);
 assert.ok(!workdayTasks(clients(next)).some(t=>t.workflow&&!t.completed));assert.equal(dayCapacity(clients(next),'2026-02-02'),0);
 assert.equal(recordApplicationNumber(next,'GOV-456').taskHistory.length,1);
});
test('Previously enrolled records with stale Submitted stage immediately stop approval reminders',()=>{
 const old={...submitted(),enrolled:true,applicationNumber:'GOV-123'};
 assert.equal(effectiveWorkflow(old).stage,'Enrolled');assert.equal(candidate(old,'approval_check_29'),undefined);assert.equal(dayCapacity(clients(old),'2026-01-30'),0);
 assert.throws(()=>recordWorkflowAction(old,candidate(submitted(),'approval_check_29'),{date:'2026-01-30',note:'Stale click'}),/no longer pending/);
});
test('Legacy workflow dates become activities once and deleting the last IEP does not restore it',()=>{
 const old=enrolled(),next=syncActivityDates(old);assert.equal(next.activities.length,2);assert.deepEqual(syncActivityDates(next),next);
 const deleted=editActivity(next,next.activities.findIndex(a=>a.type==='IEP'),null);assert.equal(deleted.workflow.iepOn,'');assert.ok(activityRequirements(deleted).includes('Complete IEP'));assert.ok(!activityRows(deleted).some(a=>a.type==='IEP'));
});
test('First activity supplies the shared anchor without fabricating earlier work',()=>{
 const old={...enrolled(),workflow:{...enrolled().workflow,iepOn:'',jobSearchOn:''}};
 const next=editActivity(old,null,{type:'Job Searching',date:'2026-01-31',note:'Resume'});
 assert.equal(next.workflow.jobSearchOn,'2026-01-31');assert.equal(candidate(next).dueDate,'2026-03-31');assert.equal(next.workflowActions.length,0);
});
test('Recording recurring Job Searching in Activity completes the same Workday task once',()=>{
 const old=enrolled(),task=candidate(old);old.taskSchedule[task.taskKey]='2026-03-30';
 const next=editActivity(old,null,{type:'Job Searching',date:'2026-03-31',note:'Reviewed applications'});
 assert.equal(next.activityDateMigration.before.jobSearchOn,'2026-01-31');assert.equal(next.workflowActions.length,1);assert.equal(next.workflowActions[0].taskKey,task.taskKey);
 assert.equal(next.workflow.jobSearchOn,'2026-03-31');assert.equal(candidate(next).dueDate,'2026-05-31');assert.equal(candidate(next).date,null);
 assert.equal(workdayTasks(clients(next)).filter(t=>t.taskKey===task.taskKey&&t.completed).length,1);
 assert.equal(activityRequirements(next).length,0);
});
test('Workday completion creates one linked activity; editing and deletion keep both views consistent',()=>{
 const old=enrolled(),task=candidate(old),done=recordWorkflowAction(old,task,{date:'2026-03-31',note:'Resume review'});
 assert.equal(done.activities.filter(a=>a.workflowActionId).length,1);assert.equal(done.workflow.jobSearchOn,'2026-03-31');
 const index=done.activities.findIndex(a=>a.workflowActionId),edited=editActivity(done,index,{type:'Job Searching',date:'2026-04-02',note:'Corrected date'});
 assert.equal(edited.workflowActions[0].date,'2026-04-02');assert.equal(edited.workflowActions[0].note,'Corrected date');assert.equal(candidate(edited).dueDate,'2026-06-02');
 const deleted=editActivity(edited,index,null);assert.equal(deleted.workflowActions.length,0);assert.equal(deleted.workflow.jobSearchOn,'2026-01-31');assert.equal(candidate(deleted).taskKey,task.taskKey);assert.equal(candidate(deleted).dueDate,'2026-03-31');assert.ok(deleted.workflowHistory.some(h=>h.action==='Activity action reopened'));
});
test('Correcting activity anchor preserves staff date and flags it for review',()=>{
 const old=syncActivityDates(enrolled()),task=candidate(old);old.taskSchedule[task.taskKey]='2026-03-30';
 const next=reconcileWorkdayDates(old,editActivity(old,1,{type:'Job Searching',date:'2026-02-03',note:'Correction'}),workflowCandidates);
 assert.equal(candidate(next).date,'2026-03-30');assert.equal(candidate(next).dueDate,'2026-04-03');assert.ok(candidate(next).needsReview);assert.equal(next.taskDateReviews[task.taskKey].retained,'2026-03-30');
});
test('Actual date validation allows enrollment before activities, rejects false stage and reversed dates',()=>{
 const old=recordApplicationNumber(submitted(),'GOV-123');assert.doesNotThrow(()=>validateWorkflow(effectiveWorkflow(old),old));
 assert.throws(()=>validateWorkflow({...old.workflow,stage:'Submitted'},old),/retain/);
 assert.throws(()=>validateWorkflow({stage:'Enrolled'},{}),/Application Number/);
 assert.throws(()=>validateWorkflow({...old.workflow,approvedOn:'2026-01-02'},old),/precede submission/);
 assert.throws(()=>editActivity(enrolled(),null,{type:'IEP',date:'2026-01-04'}),/precede/);
});
test('Exit-protected activity cannot be deleted and completed actions survive rejected edit',()=>{
 const old=recordWorkflowAction(enrolled(),candidate(enrolled()),{date:'2026-03-31',note:'Job search'});old.exit={date:'2026-04-10'};const snapshot=structuredClone(old);
 assert.throws(()=>editActivity(old,old.activities.findIndex(a=>a.workflowActionId),null),/Reopen Exit/);assert.deepEqual(old,snapshot);
});
