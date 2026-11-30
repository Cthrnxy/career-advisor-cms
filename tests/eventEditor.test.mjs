import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultEnd,validateEvent,eventTitle,timelineItems} from '../src/features/calendar/eventEditorModel.js';
import {workdayEvents,dayCapacity} from '../src/features/calendar/workdayModel.js';
import {calendarTasks,completeAppointment} from '../src/features/calendar/calendarModel.js';
test('time is optional; timed entries default to 30 minutes including midnight rollover',()=>{
 assert.deepEqual(defaultEnd('2026-11-30','09:00'),{endTime:'09:30',endDate:'2026-11-30'});
 assert.deepEqual(defaultEnd('2026-12-31','23:45'),{endTime:'00:15',endDate:'2027-01-01'});
 assert.equal(validateEvent({title:'Call supplier',date:'2026-11-30',time:''},'Task'),'');
 assert.match(validateEvent({title:'Call',date:'2026-11-30',time:'10:00',endTime:'09:30',endDate:'2026-11-30'},'Task'),/after/);
});
test('appointments require only a client, tasks need no client or Case',()=>{
 assert.equal(validateEvent({date:'2026-11-30',clientId:'c'},'Appointment',[{id:'c',cases:[]}]),'');
 assert.match(validateEvent({date:'2026-11-30'},'Appointment',[]),/client/);
 assert.match(validateEvent({date:'2026-11-30',title:''},'Task'),/title/);
 assert.equal(eventTitle({type:'Appointment',name:'Mei Chen',label:'Resume review'}),'Mei Chen · Resume review');
 assert.equal(eventTitle({type:'Task',label:'Prepare materials',name:''}),'Prepare materials');
});
test('timeline shows untimed items and overnight segments while excluding the edited event',()=>{
 const events=[{key:'a',date:'2026-11-30',time:'23:45',endTime:'00:15',endDate:'2026-12-01'},{key:'b',date:'2026-12-01',time:''}];
 assert.equal(timelineItems(events,'2026-11-30')[0].endMinute,1440);
 assert.equal(timelineItems(events,'2026-12-01')[0].endMinute,15);
 assert.equal(timelineItems(events,'2026-12-01','a')[0].startMinute,null);
});
test('Activity never generates calendar tasks or occupies automatic capacity',()=>{
 const clients=[{id:'c',cases:[{id:'r',enrolled:true,activities:[],taskSchedule:{'activity-iep':'2026-11-30'}}]}];
 assert.ok(calendarTasks(clients).every(t=>!t.taskKey.startsWith('activity-')));
 assert.equal(dayCapacity(clients,'2026-11-30'),0);
 const events=workdayEvents(clients,[{id:'manual',title:'Prepare materials',date:'2026-11-30'}]);
 assert.ok(events.find(e=>e.key==='manual:manual'&&e.name===''&&e.manual));
});
test('visit completion records one Profile comment, leaving all Case data unchanged',()=>{
 const c={id:'c',cases:[{id:'case',activities:[]}],visits:[],appointments:[{id:'a',date:'2026-11-30',title:'Resume help'}]};
 const result=completeAppointment(c,'a','2026-11-30','Updated resume');
 assert.equal(result.cases,c.cases);assert.equal(result.visits.length,1);
 assert.equal(completeAppointment(result,'a','2026-11-30','Updated resume'),result);
});
