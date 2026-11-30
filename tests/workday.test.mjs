import test from 'node:test';
import assert from 'node:assert/strict';
import {workdayTasks,workdayEvents,eventsForDay,filterWorkday,holidayName,scheduleProblem,suggestedDate,rescheduleWorkday,dayCapacity} from '../src/features/calendar/workdayModel.js';
const record={id:'r',form:'201',enrolled:true,enrollmentDate:'2026-06-01',exit:{date:'2026-08-03'},followups:[],taskSchedule:{'followup-0':'2026-11-30'}};
const clients=[{id:'c',name:'Client',cases:[record],appointments:[{id:'a',date:'2026-11-30',completed:false},{id:'b',date:'2026-12-01',completed:false}]}];
test('selected-day lists include due OR planned dates exactly once, and exclude other days',()=>{
 const t=workdayTasks(clients).find(t=>!t.completed);
 assert.equal(eventsForDay([t],'2026-10-01').length,1);
 assert.equal(eventsForDay([t],'2026-11-30').length,1);
 assert.equal(eventsForDay([{...t,dueDate:t.date}],t.date).length,1);
 assert.equal(eventsForDay([t],'2026-12-01').length,0);
 assert.equal(eventsForDay(filterWorkday(workdayEvents(clients)),'2026-11-30').length,2);
});
test('overdue requires its own filter; completed evidence records can be viewed separately',()=>{
 assert.equal(filterWorkday(workdayEvents(clients),{scope:'overdue',today:'2026-11-30'}).length,1);
 const done=[{...clients[0],cases:[{...record,followups:[{date:'2026-11-30',file:'proof.pdf'}]}]}];
 const pending=filterWorkday(workdayEvents(done));
 assert.ok(!pending.some(t=>t.taskKey==='followup-0'));
 assert.ok(filterWorkday(workdayEvents(done),{status:'completed'}).some(t=>t.taskKey==='followup-0'));
 const draft=[{...clients[0],cases:[{...record,followups:[{date:'2026-11-30'}]}]}];
 assert.ok(filterWorkday(workdayEvents(draft)).some(t=>t.taskKey==='followup-0'));
});
test('business days match original federal holiday observance across calendar years',()=>{
 assert.equal(holidayName('2027-12-31'),'New Year’s Day');
 assert.equal(holidayName('2026-11-26'),'Thanksgiving Day');
 assert.equal(holidayName('2026-05-25'),'Memorial Day');
 assert.equal(holidayName('2026-11-30'),'');
 const t=workdayTasks(clients).find(t=>!t.completed);
 assert.match(scheduleProblem(clients,t,'2026-11-28'),/weekend/);
 assert.match(scheduleProblem(clients,t,'2026-11-26'),/holiday/);
 assert.equal(suggestedDate(clients,t,'2026-11-26'),'2026-11-27');
});
test('quarter bounds clamp suggestions and rescheduling preserves case source dates with history',()=>{
 const t=workdayTasks(clients).find(t=>!t.completed);
 assert.match(scheduleProblem(clients,t,'2027-01-04'),/quarter/);
 assert.equal(suggestedDate(clients,t,'2027-01-04'),'2026-12-31');
 const next=rescheduleWorkday(clients,t,'2026-12-01','2026-11-30T12:00:00Z');
 assert.deepEqual(next.exit,record.exit);assert.equal(next.enrollmentDate,record.enrollmentDate);
 assert.equal(next.taskSchedule['followup-0'],'2026-12-01');assert.equal(next.taskHistory.length,1);
 assert.equal(record.taskSchedule['followup-0'],'2026-11-30');
 assert.equal(rescheduleWorkday(clients,t,null).taskSchedule['followup-0'],null);
 assert.throws(()=>rescheduleWorkday(clients,t,'2027-01-04'),/quarter/);
});
test('capacity counts retained completed schedules, excludes current task and ignores appointments',()=>{
 const full=[...clients,{id:'other',name:'Other',cases:Array.from({length:5},(_,i)=>({id:String(i),enrolled:true,enrollmentDate:'2026-12-01',taskSchedule:{prepare:'2026-12-01'}}))}];
 const t=workdayTasks(full).find(t=>t.key==='c:r:followup-0');
 assert.equal(dayCapacity(full,'2026-12-01',t.key),5);
 assert.match(scheduleProblem(full,t,'2026-12-01'),/five/);
 assert.equal(suggestedDate(full,t,'2026-12-01'),'2026-12-02');
 assert.equal(dayCapacity(clients,'2026-11-30',t.key),0);
 assert.equal(scheduleProblem(clients,t,'2026-11-30'),'');
});

test('completed Follow-up retains its scheduled capacity after completion clears the active plan',()=>{
 const done=[{id:'c',cases:[{...record,taskSchedule:{'followup-0':null},taskHistory:[{taskKey:'followup-0',to:'2026-11-30'}],followups:[{date:'2026-12-01',file:'proof.pdf'}]}]}];
 assert.equal(dayCapacity(done,'2026-11-30'),1);
 assert.equal(dayCapacity(done,'2026-12-01'),0);
});
