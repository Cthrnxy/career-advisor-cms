import hashes from '../case/wfcTemplates.json' with {type:'json'};
const keyFor=r=>r.form==='999'?'999':'201';
const templateFor=r=>hashes[keyFor(r)];
const clone=v=>structuredClone(v);
function snapshot(record,revision,at){const key=keyFor(record);return {revision,at,form:record.form,templateHash:templateFor(record),answers:clone(record.fields?.['original'+key]||{}),profile:clone(record.fields?.['profile'+key]||{}),schema999Version:record.fields?.schema999Version,applicationPdf:clone(record.applicationPdf||null),source:'saved'};}
export function formRevisions(record){
 const saved=record.formRevisions||[];if(saved.length)return saved;
 if(!record.fields?.['original'+keyFor(record)])return [];
 return [{...snapshot(record,record.wfcSource?.revision||1,record.wfcSource?.savedAt||''),source:'legacy baseline'}];
}
export function captureFormRevision(record,previous=record,at=new Date().toISOString()){
 const prior=(previous.wfcSource?.savedAt||previous.formRevisions?.length)?formRevisions(previous):[],revision=Math.max(record.wfcSource?.revision||0,...prior.map(v=>v.revision),0)+1;
 const item=snapshot(record,revision,at);
 // A prior exported PDF belongs only to its exported answers, never a later draft.
 if(previous.applicationPdf?.blobKey===record.applicationPdf?.blobKey)item.applicationPdf=null;
 return {...record,wfcSource:{revision,savedAt:at},formRevisions:[...prior,item]};
}
export function restoreFormRevision(record,revision,reason,at=new Date().toISOString()){
 if(record.hold)throw Error('This Case is on hold.');
 if(!reason?.trim())throw Error('Record the reason for restoring this version.');
 const old=formRevisions(record).find(v=>v.revision===revision);
 if(!old||old.form!==record.form||old.templateHash!==templateFor(record)||(record.form==='999'&&old.schema999Version!==1))throw Error('This version is unavailable or uses a different form template.');
 const key=keyFor(record),answers=clone(old.answers);
 for(const name of Object.keys(answers))if(name.startsWith('apply-'))answers[name]=false;
 const next={...record,fields:{...record.fields,['original'+key]:answers,['profile'+key]:clone(old.profile),['reviewed'+key]:{},...(key==='999'?{schema999Version:old.schema999Version}:{})},formHistory:[...(record.formHistory||[]),{at,action:'Restored answers as draft',revision,reason:reason.trim()}]};
 return captureFormRevision(next,record,at);
}
