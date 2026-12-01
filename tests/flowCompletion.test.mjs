import test from 'node:test';import assert from 'node:assert/strict';
import {verificationValues,changeVerification,sharedRound} from '../src/features/followup/verificationModel.js';
import {saveRound,addAttempt} from '../src/features/followup/followupModel.js';
import {retainHistoricalTask,migrateWorkdayHistory} from '../src/features/calendar/historyMigration.js';
import {activateHistoricalTask,historyActivationTargets} from '../src/features/calendar/historyActivation.js';
import {recordLegacyAction} from '../src/features/calendar/legacyTasks.js';
import {workdayTasks} from '../src/features/calendar/workdayModel.js';
import {buildCasePackage,applicationFromArchive} from '../src/features/case/packageFiles.js';
import {noteSnapshot} from '../src/features/notes/noteModel.js';
import {buildWfcExport,saveFormSnapshot} from '../src/features/case/wfcExport.js';
import fixtures from './fixtures/wfc-reference-choices.json' with {type:'json'};
import validator from './fixtures/wfc-extension-validator.cjs';
const client={id:'c',name:'Sample Client'};
const clients=r=>[{...client,cases:[r]}];
const original={id:'r',form:'201',enrolled:true,exit:{date:'2026-08-01'},followups:[],attachments:[{name:'proof.pdf',blobKey:'proof'}]};
test('Follow-up and verification fields share employer, wages, notes and actual date without completing a draft',()=>{
 let draft={date:'2026-10-02',employment:'Employed',employer:'First Employer',note:'Reached',file:'',verificationFields:{p1w11:'Keep this address'}};
 assert.equal(verificationValues(client,draft,0).p1w10,'First Employer');draft=changeVerification(draft,'p1w10','New Employer');draft=changeVerification(draft,'p1w17','25.75');draft=changeVerification(draft,'p1w32','10/05/2026');
 assert.equal(draft.employer,'New Employer');assert.equal(draft.date,'2026-10-05');
 let r=saveRound(original,0,{...draft,verificationFields:verificationValues(client,draft,0)});assert.equal(r.followups[0].file,'');assert.equal(r.followups[0].verificationFields.p1w17,'25.75');assert.equal(r.followups[0].verificationFields.p1w11,'Keep this address');
 r=saveRound(r,0,{...r.followups[0],note:'Edited in details',file:'proof.pdf'});assert.equal(r.followups[0].verificationFields.p1w9,'Edited in details');assert.equal(r.followups[0].history.length,2);
});
test('Legacy verification answers prefill missing details, while explicit blanks remain blank',()=>{
 assert.equal(sharedRound({verificationFields:{p1w10:'Legacy',p1w32:'10/01/2026'}}).date,'2026-10-01');assert.equal(sharedRound({employer:'',verificationFields:{p1w10:'Legacy'}}).employer,'');
 const r=addAttempt(original,0,{date:'2026-10-01',method:'Phone',result:'No Answer'});const v=verificationValues(client,r.followups[0],0);assert.equal(v.p1w6,'2026-10-01');assert.equal(r.followups[0].date,undefined);
 assert.deepEqual([v.p1w2,v.p1w3,v.p1w4,v.p1w5],[true,false,false,false]);
 const changed=changeVerification({verificationFields:{p1w20:true}},'p1w21',true);assert.equal(changed.verificationFields.p1w20,false);
});
test('Pending workflow history activates the existing task once and retains the original row',()=>{
 let r={id:'r',form:'201',workflow:{stage:'Registered',registeredOn:'2026-01-01'}};
 r=retainHistoricalTask(r,{id:'old',kind:'registered_checkin',status:'pending',due_date:'2026-01-16'},'Same Case');const entry=r.legacyWorkTasks[0],targets=historyActivationTargets(clients(r),'c','r',entry,'2026-01-16');assert.equal(targets.length,1);
 const next=activateHistoricalTask(clients(r),{clientId:'c',caseId:'r',legacyId:entry.id,taskKey:targets[0].taskKey,date:'2026-01-16',reason:'Confirmed date'});
 assert.equal(workdayTasks(clients(next)).filter(t=>!t.completed).length,1);assert.equal(workdayTasks(clients(next))[0].date,'2026-01-16');assert.deepEqual(next.legacyWorkTasks[0].raw,entry.raw);
 assert.throws(()=>activateHistoricalTask(clients(next),{clientId:'c',caseId:'r',legacyId:entry.id,taskKey:targets[0].taskKey,date:'2026-01-16',reason:'Again'}),/unactivated/);
});
test('Historical quarterly activation respects quarter bounds and never creates completion evidence',()=>{
 const r=retainHistoricalTask(original,{id:'q2',kind:'exit_quarter',source_id:'quarter:2',status:'pending',due_date:'2027-01-05'},'Quarter 2');const id=r.legacyWorkTasks[0].id;
 const args={clientId:'c',caseId:'r',legacyId:id,taskKey:'followup-1',date:'2026-10-05',reason:'Reviewed'};
 assert.throws(()=>activateHistoricalTask(clients(r),args),/quarter/);const next=activateHistoricalTask(clients(r),{...args,date:'2027-01-05'});assert.equal(next.taskSchedule['followup-1'],'2027-01-05');assert.deepEqual(next.followups,[]);assert.ok(workdayTasks(clients(next)).some(t=>t.taskKey==='followup-1'));
});
test('Manual imported reminders appear in calendar, complete independently, and rejected dates leave history unchanged',()=>{
 const r=retainHistoricalTask(original,{id:'m',kind:'manual',title:'Call training provider',status:'pending'},'Manual record'),id=r.legacyWorkTasks[0].id,args={clientId:'c',caseId:'r',legacyId:id,taskKey:`legacy:${id}`,date:'2026-10-05',reason:'Still needed'};
 assert.throws(()=>activateHistoricalTask(clients(r),{...args,date:'2026-10-04'}),/weekend/);
 const next=activateHistoricalTask(clients(r),args);assert.ok(workdayTasks(clients(next)).some(t=>t.legacy&&t.date==='2026-10-05'));
 const done=recordLegacyAction(next,id,{date:'2026-10-05',note:'Contacted',status:'completed'});assert.ok(workdayTasks(clients(done)).find(t=>t.legacy).completed);assert.deepEqual(done.followups,[]);assert.equal(done.activities,undefined);assert.equal(r.legacyWorkTasks[0].activation,undefined);
});
test('Completed imported tasks cannot activate and migration snapshots cannot mutate with later edits',()=>{
 const r=retainHistoricalTask(original,{id:'old',kind:'manual',status:'completed'},'Old history');assert.throws(()=>activateHistoricalTask(clients(r),{clientId:'c',caseId:'r',legacyId:r.legacyWorkTasks[0].id,date:'2026-10-05',reason:'No'}),/pending/);
 const migrated=migrateWorkdayHistory(clients({...original,taskSchedule:{'followup-0':'2026-10-05'}}))[0].cases[0];migrated.taskSchedule['followup-0']='2026-10-06';assert.equal(migrated.workdayMigration.before.taskSchedule['followup-0'],'2026-10-05');
});
const untar=async blob=>{const data=new Uint8Array(await blob.arrayBuffer()),decoder=new TextDecoder(),entries={};for(let offset=0;offset+512<=data.length;){const name=decoder.decode(data.subarray(offset,offset+100)).split('\0')[0];if(!name)break;const size=parseInt(decoder.decode(data.subarray(offset+124,offset+136)),8);entries[name]=decoder.decode(data.subarray(offset+512,offset+512+size));offset+=512+Math.ceil(size/512)*512;}return entries};
test('Case package includes actual saved application, latest finalized notes and independent evidence',async()=>{
 const r={...original,applicationPdf:{blobKey:'app'},exportedAt:'2026-10-01',caseNotes:[]};r.notePdfs=[{id:'notes',state:'finalized',clientName:client.name,snapshot:noteSnapshot(r),at:'2026-10-02'}];
 const blobs={app:new Blob(['actual application']),notes:new Blob(['actual finalized notes']),proof:new Blob(['independent evidence'])};const entries=await untar(await buildCasePackage(r,async(_,key)=>blobs[key],null,{client}));
 assert.equal(entries['application-201.pdf'],'actual application');assert.equal(entries['case-notes.pdf'],'actual finalized notes');assert.equal(entries['files/1-proof.pdf'],'independent evidence');assert.equal(JSON.parse(entries['manifest.json']).omissions.length,0);
 await assert.rejects(()=>buildCasePackage({...r,caseNotes:[{id:'new',revision:1,text:'Changed'}]},async(_,key)=>blobs[key],null,{client}),/outdated/);
 await assert.rejects(()=>buildCasePackage(r,async(_,key)=>key==='app'?null:blobs[key]),/missing/);
});
test('Older export archives recover their original application without regenerating or changing status',async()=>{
 const old=await buildCasePackage({id:'old',form:'999',attachments:[]},undefined,new Blob(['original export']));const next={id:'old',form:'999',exportedAt:'2026-10-01',exportArtifactId:'packet',attachments:[]};
 const packet=await buildCasePackage(next,async()=>old);assert.equal((await untar(packet))['application-999.pdf'],'original export');assert.equal(next.enrolled,undefined);
 await assert.rejects(()=>applicationFromArchive(old,'201'),/no application/);
 await assert.rejects(()=>applicationFromArchive(new Blob(['bad']),'999'),/no application/);
});
test('Every synthetic export is accepted by the pinned original Chrome extension validator',()=>{
 for(const f of fixtures){const record=saveFormSnapshot({id:'r',form:f.funding,program:'NJC',enrollmentDate:'2026-12-01',fields:{schema999Version:1,[f.funding==='999'?'original999':'original201']:f.answers}});const payload=buildWfcExport(client,record);assert.deepEqual(validator.validate(payload),[],`${f.funding} ${f.field}`);}
 const wrong=buildWfcExport(client,saveFormSnapshot({form:'501',fields:{original201:{}}}));wrong.enrollment.funding='201';assert.ok(validator.validate(wrong).length);
});
