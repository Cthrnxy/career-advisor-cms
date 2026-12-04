import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {exitEvidence,saveExitRecord} from '../src/features/case/activityExit.js';
import {assignedCaseFile} from '../src/features/case/caseFiles.js';
import {fillSupportPdf} from '../src/features/enrollment/supportPdf.js';
test('EV PDF keeps original field mapping and supports independent yes/no fields',async()=>{
 const schema=JSON.parse(await readFile(new URL('../src/features/enrollment/evSchema.json',import.meta.url)));
 const old=globalThis.fetch;globalThis.fetch=async()=>new Response(await readFile(new URL('../public/templates/ev-blank.pdf',import.meta.url)));
 try{const blob=await fillSupportPdf('ev',schema,{p1w1:'Synthetic Client',p1w2:'Test Employer',p1w20:true,p1w23:true});const pdf=await PDFDocument.load(await blob.arrayBuffer()),form=pdf.getForm();assert.equal(pdf.getPageCount(),1);assert.equal(form.getTextField('p1w1').getText(),'Synthetic Client');assert.equal(form.getTextField('p1w2').getText(),'Test Employer');assert.ok(form.getCheckBox('p1w20').isChecked());assert.ok(form.getCheckBox('p1w23').isChecked());assert.equal(form.getCheckBox('p1w21').isChecked(),false);assert.equal(form.getCheckBox('p1w22').isChecked(),false);assert.equal(form.getFields().length,schema.length)}finally{globalThis.fetch=old}
});
test('unsigned EV draft is not enrollment or Exit evidence',()=>{
 const draft={id:'draft',blobKey:'draft',unsignedDraft:true},signed={id:'signed',blobKey:'signed'};
 const record={form:'999',enrolled:true,attachments:[draft,signed],evidenceAssignments:{EV:'draft'}};
 assert.deepEqual(exitEvidence(record),[signed]);assert.equal(assignedCaseFile(record,'EV'),undefined);
 assert.throws(()=>saveExitRecord(record,{date:'2026-01-01',outcome:'Job Found',evidenceRef:'draft',evidenceType:'EV',evidenceConfirmed:true},true));
});
