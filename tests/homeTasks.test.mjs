import test from 'node:test';
import assert from 'node:assert/strict';
import {homepageTasks,filterHomeTasks,exportAge,exitMissing} from '../src/features/home/homeTasks.js';
import {calendarTasks} from '../src/features/calendar/calendarModel.js';
const today='2026-11-30';
const client={id:'client',name:'Demo',cases:[{id:'future',form:'999',taskSchedule:{prepare:'2026-12-01'}},{id:'late',form:'201',taskSchedule:{prepare:'2026-11-29'}},{id:'today',form:'999',taskSchedule:{prepare:today}},{id:'none',form:'201'}]};
test('My Tasks sorts overdue, today, future, unscheduled and defaults to due only',()=>{
 const tasks=homepageTasks([client],today);assert.deepEqual(tasks.map(t=>t.id),['late','today','future','none']);
 assert.deepEqual(filterHomeTasks(tasks).map(t=>t.id),['late','today']);assert.equal(filterHomeTasks(tasks,'Unscheduled')[0].id,'none');assert.equal(filterHomeTasks(tasks,'All','Activity').length,0);
});
test('contact reattempt dates do not create homepage reminders, but stay in Workday',()=>{
 const record={id:'f',form:'201',enrolled:true,exit:{date:'2026-08-01'},followups:[{nextContactDate:today}],taskSchedule:{'followup-0':today,'followup-2':'2027-04-03'}};
 const clients=[{...client,cases:[record]}];const tasks=homepageTasks(clients,today);
 assert.equal(tasks.length,1);assert.equal(tasks[0].date,'2026-10-01');assert.equal(tasks[0].type,'Follow-up');
 assert.equal(calendarTasks(clients)[0].date,today);assert.equal(calendarTasks(clients).length,2);
});
test('Exit drafts retain missing conditions and Case context while export age is informational',()=>{
 const record={id:'e',form:'201',enrolled:true,program:'NJC',exitDraft:{},activities:[]};const tasks=homepageTasks([{...client,cases:[record]}],today);
 assert.equal(tasks[0].label,'Continue Exit');assert.ok(exitMissing(record).includes('Exit evidence'));assert.ok(exitMissing(record).includes('Complete IEP'));assert.equal(tasks[0].record.program,'NJC');assert.equal(tasks.filter(t=>t.type==='Activity').length,0);
 assert.equal(exportAge('2026-11-25T12:00:00Z',today),5);assert.equal(exportAge('',today),null);
});
