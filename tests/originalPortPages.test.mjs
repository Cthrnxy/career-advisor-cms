import test from 'node:test';
import assert from 'node:assert/strict';
import {readImportSource,mapImportRows,reviewMappedRows,commitImportReview,importBatches} from '../src/features/imports/importWorkflow.js';
import {captureFormRevision,formRevisions,restoreFormRevision} from '../src/features/enrollment/formHistory.js';
import {replaceDocument,restoreDocument,reviewDocument,editDocumentMetadata} from '../src/features/documents/documentHistory.js';
import {reassignNote} from '../src/features/notes/noteReassignment.js';
import {noteSnapshot} from '../src/features/notes/noteModel.js';
import {reopenLegacyReminder,legacyReminderTasks} from '../src/features/calendar/legacyTasks.js';
import {addSignedCopy,reviewSignedCopy} from '../src/features/enrollment/signedCopies.js';
import {PDFDocument} from 'pdf-lib';
const at='2026-12-01T20:00:00.000Z';
const client={id:'c1',recordNumber:'R1',name:'Example Client',phone:'4155550100',email:'old@example.test',cases:[{id:'r',applicationNumber:'GOV1'}],docs:[{id:'d'}],visits:[{date:'2026-01-01'}]};
const reviewCsv=(text,clients=[client])=>{const source=readImportSource(text,'clients.csv');return reviewMappedRows(mapImportRows(source,source.mapping),clients)};
test('mapped import merges only selected nonempty profile fields, keeps Cases and records batch audit',()=>{
 const review=reviewCsv('id,name,email,phone\nc1,Example Client,new@example.test,\nc2,New Client,,4155550101');
 assert.deepEqual(review.map(r=>r.status),['update','new']);const original=structuredClone(client);
 const next=commitImportReview([client],review,[2],{filename:'clients.csv'},{at,id:()=> 'batch'});
 assert.equal(next.length,1);assert.equal(next[0].email,'new@example.test');assert.equal(next[0].phone,client.phone);assert.deepEqual(next[0].cases,client.cases);assert.deepEqual(next[0].docs,client.docs);assert.deepEqual(client,original);
 assert.equal(importBatches(next)[0].entries[0].changes[0].before,'old@example.test');assert.equal(importBatches(next)[0].acceptedRows,1);
 assert.throws(()=>commitImportReview([{...client,email:'changed@example.test'}],review,[2],{filename:'x'}),/changed after review/);
});
test('import never matches government application numbers and rejects conflicting/duplicate identities',()=>{
 const source=readImportSource('name,Application Number,Applicant Number\nExample Client,GOV1,R1','x.csv');assert.equal(source.mapping.recordNumber,'Applicant Number');
 const rows=mapImportRows(source,source.mapping);assert.equal(rows[0].recordNumber,'R1');assert.equal(reviewMappedRows(rows,[client])[0].targetId,'c1');
 assert.equal(reviewCsv('id,recordNumber,name\nother,R1,Example Client')[0].status,'invalid');
 assert.equal(reviewCsv('id,name\nc1,Example Client\nc1,Example Client')[1].status,'invalid');
 assert.equal(reviewCsv('name,phone\nSame,4155550199\nDifferent,4155550199',[])[1].status,'invalid');
 assert.equal(reviewCsv('name,intakeDate\nSomeone,2026-02-30')[0].status,'invalid');
 assert.throws(()=>readImportSource('[null]','x.json'),/array of client records/);
});
test('possible duplicates require an explicit match or distinct-person choice; new blanks never overwrite',()=>{
 const source=readImportSource('name,phone,email\nExample Client,4155550100,new@example.test','x.csv'),rows=mapImportRows(source,source.mapping);
 assert.equal(reviewMappedRows(rows,[client])[0].status,'match');
 const matched=reviewMappedRows(rows,[client],{2:'c1'});assert.equal(matched[0].status,'update');
 const distinct=reviewMappedRows(rows,[client],{2:'__new__'});assert.equal(distinct[0].status,'new');assert.equal(commitImportReview([client],distinct,[2],{filename:'x'}).length,2);
 const mapped=mapImportRows(readImportSource('Given,Family\nTest,Person','x.csv'),{firstName:'Given',lastName:'Family'});assert.equal(mapped[0].name,'Test Person');
});
test('form versions retain old answers and restore as a new unreviewed draft without changing lifecycle',()=>{
 let r={id:'r',form:'999',applicationNumber:'GOV1',enrolled:true,fields:{original999:{p1w1:'Old','apply-p4w1':true},schema999Version:1,reviewed999:{1:true}}};
 r=captureFormRevision(r,r,at);assert.equal(r.wfcSource.revision,1);const first=structuredClone(r);
 r=captureFormRevision({...r,fields:{...r.fields,original999:{p1w1:'New'}}},r,at);assert.equal(r.wfcSource.revision,2);assert.equal(formRevisions(r)[0].answers.p1w1,'Old');
 const next=restoreFormRevision(r,1,'Correct accidental edit',at);assert.equal(next.fields.original999.p1w1,'Old');assert.equal(next.fields.original999['apply-p4w1'],false);assert.deepEqual(next.fields.reviewed999,{});assert.equal(next.enrolled,true);assert.equal(next.applicationNumber,'GOV1');assert.equal(next.wfcSource.revision,3);assert.deepEqual(first.formRevisions[0].answers,formRevisions(next)[0].answers);
 assert.throws(()=>restoreFormRevision({...r,hold:true},1,'x'),/hold/);
});
test('draft versions do not associate a previously exported PDF with different answers',()=>{
 const old=captureFormRevision({form:'201',fields:{original201:{p3w10:'A'}},applicationPdf:{blobKey:'pdf'}},{form:'201'},at);
 const next=captureFormRevision({...old,fields:{original201:{p3w10:'B'}}},old,at);
 assert.equal(next.formRevisions[0].applicationPdf.blobKey,'pdf');assert.equal(next.formRevisions[1].applicationPdf,null);
});
test('document replacement retains bytes reference and review history; restore requires review again',()=>{
 const old={id:'d',name:'a.pdf',blobKey:'a',reviewed:true,evidence:{A:['Passport']}},next=replaceDocument(old,{id:'d',name:'b.pdf',blobKey:'b'},at);
 assert.equal(next.versions[0].blobKey,'a');assert.equal(next.reviewed,false);const restored=restoreDocument(next,0,'Wrong file',at);assert.equal(restored.blobKey,'a');assert.equal(restored.versions[1].blobKey,'b');assert.equal(restored.reviewed,false);
 assert.equal(reviewDocument(restored,true,at).reviewed,true);assert.equal(editDocumentMetadata(old,{evidence:{B:['ID']}},at).reviewed,false);assert.throws(()=>reviewDocument({name:'old'},true),/Upload/);
});
test('moving a note invalidates both PDF snapshots and retains revision/audit/archived state',()=>{
 const source={id:'a',caseNotes:[{id:'n',date:'2026-12-01',text:'Helped client',revision:2,reviewed:true}]},target={id:'b',caseNotes:[]};
 const client={id:'c',cases:[source,target]},snapshots=client.cases.map(noteSnapshot),result=reassignNote(client,'a','n','b','Wrong Case',2,at);
 assert.equal(result.cases[0].caseNotes.length,0);assert.equal(result.cases[1].caseNotes[0].revision,3);assert.equal(result.cases[1].caseNotes[0].reviewed,false);assert.equal(result.cases[1].caseNotes[0].enrollmentId,'b');assert.notEqual(noteSnapshot(result.cases[0]),snapshots[0]);assert.notEqual(noteSnapshot(result.cases[1]),snapshots[1]);assert.equal(source.caseNotes.length,1);
 assert.throws(()=>reassignNote(client,'a','n','outside','x',2),/different Case/);assert.throws(()=>reassignNote(client,'a','n','b','x',1),/changed/);
});
test('reopening imported reminders preserves completion evidence and reopens unscheduled',()=>{
 const r={id:'r',activities:[{id:'proof'}],legacyWorkTasks:[{id:'t',title:'Call',activation:{independent:true,status:'completed',completedDate:'2026-11-30',note:'Called'}}],taskSchedule:{'legacy:t':'2026-11-30'}};
 const next=reopenLegacyReminder(r,'t','Need another call',at);assert.equal(next.taskSchedule['legacy:t'],null);assert.equal(next.legacyWorkTasks[0].activation.status,'pending');assert.equal(next.taskHistory[0].before.completedDate,'2026-11-30');assert.deepEqual(next.activities,r.activities);assert.equal(legacyReminderTasks([{id:'c',cases:[next]}])[0].completed,false);assert.throws(()=>reopenLegacyReminder(next,'t','again'),/completed or dismissed/);
});
test('signed application copies enforce exact page count and tie review to a saved form revision',async()=>{
 const doc=await PDFDocument.create();doc.addPage();const wrong=new Blob([await doc.save()],{type:'application/pdf'}),r={id:'r',form:'999',wfcSource:{revision:1}};
 await assert.rejects(()=>addSignedCopy(r,wrong),/all 8 pages/);for(let i=1;i<8;i++)doc.addPage();const blob=new Blob([await doc.save()],{type:'application/pdf'}),stored=new Map(),read=async(op,key,value)=>op==='put'?stored.set(key,value):stored.get(key);
 const next=await addSignedCopy(r,blob,{read,at});assert.equal(next.signedCopies.length,1);assert.equal(next.signedCopies[0].reviewed,false);assert.equal(stored.size,1);assert.equal(reviewSignedCopy(next,next.signedCopies[0].id,at).signedCopies[0].reviewedRevision,1);
});
import {draftNoteText} from '../src/features/notes/noteDrafting.js';
import drafts from './fixtures/original-note-drafts.json' with {type:'json'};
import {saveRecordDetails} from '../src/features/client/recordDetails.js';
test('General and NJC note drafting matches 26 fixtures from original Python implementation',()=>{
 for(const f of drafts.fixtures)assert.equal(draftNoteText(f.input),f.expected,f.input.activity||f.input.category);
 assert.throws(()=>draftNoteText({facts:''}),/Enter brief facts/);
});
test('historical intake is independent from first service and Case government number',()=>{
 const c={...client,intakeDate:'2026-12-01'},next=saveRecordDetails(c,{recordNumber:'R1',intakeOrigin:'historical',historicalIntakeDate:'2020-01-02',citizenship:'Non-US citizen'},[c]);
 assert.equal(next.intakeDate,'2026-12-01');assert.equal(next.historicalIntakeDate,'2020-01-02');assert.equal(next.cases[0].applicationNumber,'GOV1');assert.throws(()=>saveRecordDetails(c,{recordNumber:'used'},[c,{id:'c2',recordNumber:'used'}]),/already/);
});
import {buildCasePackage} from '../src/features/case/packageFiles.js';
test('Case package includes only latest signed copy reviewed against current form',async()=>{
 const r={id:'r',form:'999',wfcSource:{revision:2},signedCopies:[{id:'s',blobKey:'signed',reviewed:true,reviewedRevision:2}]},read=async()=>new Blob(['signed-pdf']);
 const full=await buildCasePackage(r,read);assert.match(await full.text(),/signed-application-999.pdf/);
 const stale=await buildCasePackage({...r,wfcSource:{revision:3}},read);assert.doesNotMatch(await stale.text(),/signed-application-999.pdf/);assert.match(await stale.text(),/needs review/);
});
