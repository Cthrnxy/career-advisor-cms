import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,importRows,reviewImport,newImportedClient} from '../src/features/imports/clientImport.js';
import {automaticValues,originalIssues} from '../src/features/enrollment/original201Model.js';
import {followupCount} from '../src/caseWorkflow.js';
import {workflowCandidates,allocateWorkflowTasks,recordWorkflowAction,validateWorkflow} from '../src/features/calendar/workflowTasks.js';
import {workdayTasks,scheduleProblem,holidayName,asDate} from '../src/features/calendar/workdayModel.js';
const client=r=>[{id:'c',name:'Test',cases:[r]}];
const business=d=>![0,6].includes(asDate(d).getDay())&&!holidayName(d);
test('CSV preserves quoted multiline values, BOM, leading-zero phone and rejects broken quoting',()=>{
 const rows=importRows('\uFEFFname,phone,needs\r\n"Test, One",0123456789,"Resume\nInterview"','clients.csv');
 assert.equal(rows[0].name,'Test, One');assert.equal(rows[0].phone,'0123456789');assert.equal(rows[0].needs,'Resume\nInterview');assert.throws(()=>parseCsv('name\n"unfinished'));
});
test('Import previews duplicate phone/name/email and leaves existing data untouched',()=>{
 const existing=[{name:'Original',phone:'4155550123'}],snapshot=JSON.stringify(existing);
 const rows=reviewImport([{name:'Different',phone:'+1 (415) 555-0123'},{name:''},{name:'New',phone:'4155550999'},{name:'New',phone:'4155550999'}],existing);
 assert.equal(rows.filter(r=>!r.issue).length,1);assert.equal(JSON.stringify(existing),snapshot);assert.deepEqual(newImportedClient(rows[2],'c').cases,[]);
});
test('Funding 501 uses DW flags, requires a category, and 999 still has one follow-up',()=>{
 const v=automaticValues({}, {form:'501',applicationNumber:''});assert.equal(v.p1w2,false);assert.equal(v.p1w3,true);assert.equal(v.p3w3,true);assert.equal(v.p8w3,true);assert.equal(v.p3w6,'');
 assert.ok(originalIssues(v,{form:'501'}).some(i=>i.message.includes('Dislocated Worker category')));
 assert.equal(followupCount({form:'999'}),1);assert.equal(followupCount({form:'501'}),4);
});
test('Approval deadlines move earlier across weekends and prohibit later rescheduling',()=>{
 const r={id:'r',form:'201',enrollmentDate:'2026-10-01',workflow:{stage:'Submitted',registeredOn:'2026-09-20',submittedOn:'2026-10-03'}};
 const tasks=allocateWorkflowTasks(client(r),business);assert.equal(tasks.length,2);assert.ok(tasks.every(t=>business(t.date)&&t.date<=t.deadline));
 assert.match(scheduleProblem(client(r),tasks[0],'2026-11-02'),/deadline/);
});
test('Job progress uses 14 days, activity uses two calendar months and completion advances recurrence',()=>{
 const r={id:'r',form:'201',workflow:{stage:'Enrolled',registeredOn:'2026-01-01',submittedOn:'2026-01-02',approvedOn:'2026-01-05',iepOn:'2026-01-05',jobSearchOn:'2026-01-31'}};
 const tasks=workflowCandidates(client(r));assert.equal(tasks.find(t=>t.kind==='job_progress').dueDate,'2026-02-14');const activity=tasks.find(t=>t.kind==='job_activity');assert.equal(activity.dueDate,'2026-03-31');
 const updated=recordWorkflowAction(r,activity,{date:'2026-03-31',note:'Provided job leads'});assert.equal(updated.activities.find(a=>a.workflowActionId).type,'Job Searching');assert.ok(updated.activities.some(a=>a.type==='IEP'));assert.equal(workflowCandidates(client(updated)).find(t=>t.kind==='job_activity').dueDate,'2026-05-31');
 assert.throws(()=>recordWorkflowAction(updated,activity,{date:'2026-03-31',note:'Duplicate'}),/already/);
});
test('Automatic tasks have at most five bookings per business day',()=>{
 const clients=Array.from({length:12},(_,i)=>({id:'c'+i,name:'Client '+i,cases:[{id:'r',workflow:{stage:'Registered',registeredOn:'2026-01-01'}}]}));
 const tasks=workdayTasks(clients).filter(t=>t.workflow),counts={};for(const t of tasks){assert.ok(business(t.date));counts[t.date]=(counts[t.date]||0)+1}assert.ok(Object.values(counts).every(n=>n<=5));assert.equal(tasks.length,12);
});
test('Workflow requires explicit actual dates instead of treating export or application number as government approval',()=>{
 assert.throws(()=>validateWorkflow({stage:'Enrolled',registeredOn:'2026-01-01',submittedOn:'2026-01-02'},{}),/required/);
 assert.equal(workflowCandidates(client({id:'r',enrolled:true,applicationNumber:'government-number'})).length,0);
});
test('Source verification and Case Note templates remain fillable and blank',async()=>{
 const {readFile}=await import('node:fs/promises');const {PDFDocument}=await import('pdf-lib');
 for(const [name,pages] of [['followup',1],['case-notes',6]]){const doc=await PDFDocument.load(await readFile(new URL(`../public/templates/${name}-blank.pdf`,import.meta.url)));assert.equal(doc.getPageCount(),pages);assert.ok(doc.getForm().getFields().length>20);for(const f of doc.getForm().getFields())if(f.constructor.name==='PDFTextField')assert.ok(!f.getText())}
});
