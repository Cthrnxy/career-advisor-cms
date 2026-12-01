import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {PDFDocument,PDFName} from 'pdf-lib';
import {schema,initialOriginalValues,updateOriginal,originalIssues} from '../src/features/enrollment/original999Model.js';
import {fillOriginal999} from '../src/features/enrollment/original999Pdf.js';
import {followupCount} from '../src/caseWorkflow.js';
const source=()=>readFile(new URL('../public/templates/999-blank.pdf',import.meta.url));
const client={name:'Sample Client',phone:'4155550100',email:'sample@example.com',address:'123 Example St',unit:'2',city:'San Francisco',state:'CA',zip:'94103'};
const ready={id:'test',form:'999',attachments:[{id:'id',blobKey:'id'},{id:'iep',blobKey:'iep'}],evidenceAssignments:{ID:'id',IEP:'iep'},signatureFiles:{'Client Signature':{blobKey:'sig'},'CA Signature':{blobKey:'sig'}}};
test('999 original template preserves all 8 pages and 165 independently addressable blank fields',async()=>{
 const pdf=await PDFDocument.load(await source()),fields=pdf.getForm().getFields();assert.equal(pdf.getPageCount(),8);assert.equal(fields.length,165);assert.equal(new Set(fields.map(f=>f.getName())).size,165);
 for(const f of fields){if(f.constructor.name==='PDFTextField')assert.ok(!f.getText());if(f.constructor.name==='PDFCheckBox')assert.equal(f.isChecked(),false)}
 assert.equal(schema.fields.filter(f=>f.type==='Signature').length,8);assert.equal(followupCount(ready),1);
});
test('999 prefill and saved drafts preserve editable client data and link repeated contact fields',()=>{
 const v=initialOriginalValues(ready,client);assert.equal(v.p1w1,'Sample');assert.equal(v.p1w2,'Client');assert.equal(v.p1w11,client.address);assert.equal(v.p7w2,client.phone);
 const changed=updateOriginal(v,schema.fields.find(f=>f.key==='p1w16'),'4155550101');assert.equal(changed.p7w2,'4155550101');assert.equal(v.p7w2,client.phone);
 assert.deepEqual(initialOriginalValues({...ready,fields:{schema999Version:1,original999:changed}},{...client,phone:'new'}),changed);
 const migrated=initialOriginalValues({...ready,fields:{original999:{'First Name':'Previous','Date':'ambiguous','Photo Release':'Yes'}}},client);assert.equal(migrated.p1w1,'Previous');assert.equal(migrated.p2w36,undefined);assert.equal(migrated.p6w4,true);assert.equal(migrated.p6w5,false);
});
test('999 exclusive options, dates and signed-page requirements block inconsistent export',()=>{
 let v=initialOriginalValues(ready,client);v.p1w35=true;v=updateOriginal(v,schema.fields.find(f=>f.key==='p1w36'),true);assert.equal(v.p1w35,false);
 v.p6w4=true;v=updateOriginal(v,schema.fields.find(f=>f.key==='p6w5'),true);assert.equal(v.p6w4,false);
 const reviewed=Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,true]));assert.deepEqual(originalIssues(v,ready,reviewed),[]);
 assert.ok(originalIssues({...v,p1w3:'02',p1w4:'30',p1w5:'2026'},ready,reviewed).some(x=>x.key==='p1w3'));
 assert.ok(originalIssues({...v,'apply-p4w2':true},ready,reviewed).some(x=>x.key==='p4w3'));
 assert.equal(originalIssues(v,ready,{}).filter(x=>x.key.startsWith('review-')).length,8);
});
test('999 export writes canonical field values, independent signing dates and saved signature images',async()=>{
 const values={...initialOriginalValues(ready,client),p1w20:true,p2w36:'12/01/2026',p4w4:'12/02/2026','apply-p4w1':true,p7w5:'Customer service experience.\nPracticed interview skills.'};
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64');
 const bytes=await fillOriginal999(values,ready,await source(),async()=>new Blob([png],{type:'image/png'}));
 const pdf=await PDFDocument.load(bytes),form=pdf.getForm();assert.equal(form.getTextField('p1w1').getText(),'Sample');assert.equal(form.getTextField('p2w36').getText(),'12/01/2026');assert.equal(form.getTextField('p4w4').getText(),'12/02/2026');assert.ok(form.getCheckBox('p1w20').isChecked());assert.ok(pdf.getPage(3).node.Resources().get(PDFName.of('XObject')));
 for(const key of ['p1w1','p2w36','p4w4'])assert.ok(form.getTextField(key).acroField.getWidgets()[0].getNormalAppearance());
 if(process.env.CMS_PDF_QA_PATH)await writeFile(process.env.CMS_PDF_QA_PATH,bytes);
});
