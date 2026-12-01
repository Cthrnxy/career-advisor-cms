import test from 'node:test';import assert from 'node:assert/strict';
import fixtures from './fixtures/wfc-reference-choices.json' with {type:'json'};
import schema999 from './fixtures/wfc-999.schema.json' with {type:'json'};import schema501 from './fixtures/wfc-501.schema.json' with {type:'json'};
import {buildWfcExport,saveFormSnapshot} from '../src/features/case/wfcExport.js';
import {prefillCase} from '../src/features/enrollment/casePrefill.js';
import {initialOriginalValues as initial999} from '../src/features/enrollment/original999Model.js';
import {initialOriginalValues as initial201} from '../src/features/enrollment/original201Model.js';
import {migrateWorkdayHistory,retainHistoricalTask,resolveHistoryReview} from '../src/features/calendar/historyMigration.js';
import {saveNote,reviewNotes,noteSnapshot,archiveNote} from '../src/features/notes/noteModel.js';
const client={id:'test-client',name:'Sample Client',phone:'4155550100'};
const record=(funding,answers)=>saveFormSnapshot({id:'test-case',form:funding,program:'NJC',enrollmentDate:'2026-12-01',fields:{schema999Version:1,[funding==='999'?'original999':'original201']:answers}});
function checkSchema(value,s){if(s.const!==undefined)assert.deepEqual(value,s.const);if(s.type==='object'){assert.equal(typeof value,'object');for(const k of s.required||[])assert.ok(k in value,k);for(const [k,v] of Object.entries(value))if(s.properties?.[k])checkSchema(v,s.properties[k]);else if(s.additionalProperties===false)assert.fail(k);}if(s.type==='integer')assert.ok(Number.isInteger(value)&&value>=(s.minimum||0));if(s.type==='array'){assert.ok(Array.isArray(value));for(const v of value)if(s.items)checkSchema(v,s.items);}if(s.enum)assert.ok(s.enum.includes(value));}
test('WFC portal sections match original Python exporter for every individual source choice',()=>{for(const f of fixtures){const got=buildWfcExport(client,record(f.funding,f.answers));assert.deepEqual(got.sections,f.sections,`${f.funding} ${f.field}`);checkSchema(got,f.funding==='999'?schema999:f.funding==='501'?schema501:{...schema501,properties:{...schema501.properties,mapping_version:{const:'wioa-201-v1'},enrollment:{type:'object'},target:{type:'object'}}});}});
test('WFC requires saved revision, preserves manual issues, blocks identity mismatch and never generates application number',()=>{
 assert.throws(()=>buildWfcExport(client,{form:'999',fields:{original999:{}}}),/Save Draft/);const r=record('999',{p1w1:'Someone',p1w2:'Else',p1w3:'02',p1w4:'30',p1w5:'2000'});const out=buildWfcExport(client,r);assert.ok(out.issues.some(i=>i.code==='identity_conflict'&&i.severity==='blocking'));assert.ok(out.issues.some(i=>i.code==='invalid_date'));assert.equal(out.applicationNumber,undefined);assert.equal(saveFormSnapshot(r).wfcSource.revision,2);
});
test('999 same-form, 999 to 201/501 and 201 to 999 answers reach editor without lifecycle or signature copying',()=>{
 const source={id:'old',form:'999',fields:{schema999Version:1,original999:{p1w1:'Sample',p1w2:'Client',p1w11:'Old Address',p1w16:'555',p2w27:'3',p2w28:'20000',p1w20:true,p2w36:'old-date','apply-p4w1':true}}};
 const copy=prefillCase({id:'new',form:'999',fields:{}},source),v=initial999(copy,client);assert.equal(v.p1w11,'Old Address');assert.equal(v.p7w2,'555');assert.equal(v.p1w20,true);assert.equal(v.p2w36,undefined);assert.equal(v['apply-p4w1'],undefined);assert.equal(copy.attachments,undefined);
 for(const form of ['201','501']){const n=initial201(prefillCase({form,fields:{}},source),client);assert.equal(n.p3w10,'Old Address');assert.equal(n.p7w28,'3');}
 const other=initial999(prefillCase({form:'999',fields:{}},{form:'201',fields:{original201:{p3w10:'201 Address',p7w28:'4'}}}),client);assert.equal(other.p1w11,'201 Address');assert.equal(other.p2w27,'4');source.fields.original999.p1w11='Changed';assert.equal(v.p1w11,'Old Address');
});
test('History migration is idempotent, preserves old data and retains uncertain work for review',()=>{
 const r={id:'r',taskSchedule:{prepare:'2026-01-01'},taskHistory:[{taskKey:'prepare',from:'2025-12-30',to:'2026-01-01'}],workflowActions:[{status:'dismissed',taskKey:'old'}],followups:[{date:'2026-04-01',note:'Old'}]};const before=structuredClone(r),m=migrateWorkdayHistory([{id:'c',cases:[r]}],'2026-12-01');assert.deepEqual(r,before);assert.deepEqual(m[0].cases[0].taskSchedule,r.taskSchedule);assert.ok(m[0].cases[0].workdayMigration.reviews.length);assert.deepEqual(migrateWorkdayHistory(m),m);
 const imported=retainHistoricalTask(m[0].cases[0],{id:'native-1',kind:'followup',status:'completed',due_date:'2026-04-01'},'Matched old Case');assert.equal(imported.legacyWorkTasks[0].status,'completed');assert.deepEqual(imported.followups,r.followups);assert.throws(()=>retainHistoricalTask(imported,{id:'native-1',kind:'followup',status:'completed'},'duplicate'),/already/);assert.equal(resolveHistoryReview(imported,'workflow-anchor','Awaiting dates','defer').workdayMigration.reviews[0].status,'pending');
});
test('Formal note review uses a snapshot, revision conflict protection and archive/restore review reset',()=>{
 let r=saveNote({id:'r'},{date:'2026-12-01',text:'Provided resume assistance',counselor:'Demo CA',category:'Job search'});const snap=noteSnapshot(r);r=reviewNotes(r,snap);assert.ok(r.caseNotes[0].reviewed);const old=r.caseNotes[0];r=saveNote(r,{...old,text:'Updated note'});assert.equal(r.caseNotes[0].reviewed,false);assert.throws(()=>reviewNotes(r,snap),/changed/);assert.throws(()=>saveNote(r,{...old,text:'Outdated edit'}),/changed/);r=archiveNote(r,old.id);assert.ok(r.caseNotes[0].archived);r=archiveNote(r,old.id);assert.equal(r.caseNotes[0].reviewed,false);
});

test('Corrected workflow anchors keep staff dates and completed history, with explicit review',async()=>{
 const {reconcileWorkdayDates}=await import('../src/features/calendar/historyMigration.js');const {workflowCandidates}=await import('../src/features/calendar/workflowTasks.js');
 const old={id:'r',enrollmentDate:'2026-10-01',workflow:{stage:'Submitted',submittedOn:'2026-10-02',registeredOn:'2026-09-01'},taskSchedule:{'workflow:approval_check_29:once':'2026-10-29'},workflowActions:[{id:'done',taskKey:'workflow:approval_check_30:once',status:'completed',date:'2026-10-31'}]};
 const next=reconcileWorkdayDates(old,{...old,enrollmentDate:'2026-10-05'},workflowCandidates);assert.equal(next.taskSchedule['workflow:approval_check_29:once'],'2026-10-29');assert.ok(next.taskDateReviews['workflow:approval_check_29:once']);assert.deepEqual(next.workflowActions,old.workflowActions);assert.ok(workflowCandidates([{id:'c',cases:[next]}])[0].needsReview);
});

test('Case Note PDF supports more than 24 notes while retaining editable fields',async()=>{
 const {buildCaseNotePdf}=await import('../src/features/notes/caseNotePdf.js');const {readFile}=await import('node:fs/promises');const {PDFDocument}=await import('pdf-lib');const schema=JSON.parse(await readFile(new URL('../src/features/enrollment/case-notesSchema.json',import.meta.url)));const notes=Array.from({length:25},(_,i)=>({date:'2026-12-01',counselor:'Demo CA',text:'Note '+(i+1)}));const blob=await buildCaseNotePdf(client,notes,await readFile(new URL('../public/templates/case-notes-blank.pdf',import.meta.url)));const doc=await PDFDocument.load(await blob.arrayBuffer());assert.equal(doc.getPageCount(),12);assert.equal(doc.getForm().getFields().length,schema.length*2);assert.ok(doc.getForm().getFields().some(f=>f.getText?.()==='Note 25'));
});
