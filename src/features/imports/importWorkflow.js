import {parseCsv,newImportedClient,importFields} from './clientImport.js';
import {validDate} from '../case/dates.js';
export const fields={id:'Internal client ID',recordNumber:'Client record number',name:'Full name',firstName:'First name',lastName:'Last name',phone:'Phone',email:'Email',address:'Address',unit:'Unit',city:'City',state:'State',zip:'ZIP',needs:'Current need',intakeDate:'Intake date',program:'Program'};
const norm=v=>String(v??'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const digits=v=>String(v||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
const copy=v=>structuredClone(v);
export function readImportSource(text,filename){
 let headers,rows;
 if(/\.json$/i.test(filename)){
  const data=JSON.parse(text);if(!Array.isArray(data)||data.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('JSON must contain an array of client records.');
  headers=[...new Set(data.flatMap(Object.keys))];rows=data.map(r=>headers.map(h=>r[h]??''));
 }else{[headers,...rows]=parseCsv(text.replace(/^\uFEFF/,''));}
 if(!headers?.length||!rows.length)throw Error('The file has no client rows.');
 if(rows.length>5000)throw Error('Import up to 5,000 rows at a time.');
 if(new Set(headers).size!==headers.length)throw Error('Column headings must be unique.');
 const mapping={};
 for(const key of Object.keys(fields)){
  const aliases={id:['id','internalid','internalclientid'],recordNumber:['recordnumber','clientrecordnumber','applicantnumber'],firstName:['firstname'],lastName:['lastname']}[key]||importFields[key]||[norm(key)];
  const header=headers.find(h=>aliases.includes(norm(h)));if(header!==undefined)mapping[key]=header;
 }
 return {headers,rows,mapping};
}
export function mapImportRows(source,mapping){
 const columns=Object.values(mapping).filter(Boolean);if(new Set(columns).size!==columns.length)throw Error('Map each source column only once.');
 return source.rows.map((values,i)=>{
  const row={sourceRow:i+2};for(const key of Object.keys(fields)){const value=values[source.headers.indexOf(mapping[key])];if(value!==null&&typeof value==='object')throw Error(`Row ${i+2}: map text fields only; nested Case data needs a separate transfer.`);row[key]=String(value??'').trim();}
  row.name=row.name||[row.firstName,row.lastName].filter(Boolean).join(' ');delete row.firstName;delete row.lastName;return row;
 });
}
const profileKeys=['recordNumber',...Object.keys(importFields)];
export const profileSnapshot=c=>JSON.stringify(Object.fromEntries(['id',...profileKeys].map(k=>[k,c[k]||''])));
export function reviewMappedRows(rows,clients,links={}){
 const seenIds=new Set(),seenNumbers=new Set(),seenTargets=new Set(),seenContacts=new Set();
 return rows.map(row=>{
  const problems=[];let target;
  if(!row.name)problems.push('Name is required.');
  if(row.intakeDate&&!validDate(row.intakeDate))problems.push('Intake date must use YYYY-MM-DD.');
  if(row.id){if(seenIds.has(row.id))problems.push('Repeated client ID in file.');seenIds.add(row.id);}
  if(row.recordNumber){if(seenNumbers.has(row.recordNumber))problems.push('Repeated client record number in file.');seenNumbers.add(row.recordNumber);}
  const byId=row.id?clients.filter(c=>c.id===row.id):[],byNumber=row.recordNumber?clients.filter(c=>c.recordNumber===row.recordNumber):[];
  if(byNumber.length>1)problems.push('More than one client has this record number.');
  if(byId[0]&&byNumber[0]&&byId[0].id!==byNumber[0].id)problems.push('Client ID and record number identify different clients.');
  target=byId[0]||byNumber[0];
  if(links[row.sourceRow]&&links[row.sourceRow]!=='__new__'){const chosen=clients.find(c=>c.id===links[row.sourceRow]);if(!chosen)problems.push('Selected client no longer exists.');else if(target&&target.id!==chosen.id)problems.push('Selected client conflicts with the file identifier.');else target=chosen;}
  if(target&&row.id&&row.id!==target.id)problems.push('Internal client ID cannot be changed.');
  if(target&&row.recordNumber&&target.recordNumber&&row.recordNumber!==target.recordNumber)problems.push('Client record number conflicts with the selected client.');
  const candidates=clients.filter(c=>(digits(row.phone).length>=7&&digits(c.phone)===digits(row.phone))||(row.email&&norm(c.email)===norm(row.email))||norm(c.name)===norm(row.name));
  const matchRequired=!target&&candidates.length>0&&links[row.sourceRow]!=='__new__';
  if(target){if(seenTargets.has(target.id))problems.push('Multiple rows would update the same client.');seenTargets.add(target.id);}
  const contactKeys=[row.name&&'name:'+norm(row.name),digits(row.phone).length>=7&&'phone:'+digits(row.phone),row.email&&'email:'+row.email.toLowerCase()].filter(Boolean);
  if(!target&&!matchRequired&&contactKeys.some(k=>seenContacts.has(k)))problems.push('Possible duplicate new client in this file.');
  if(!target)contactKeys.forEach(k=>seenContacts.add(k));
  const changes=profileKeys.filter(k=>row[k]&&row[k]!==String(target?.[k]||'')).map(key=>({key,before:target?.[key]||'',after:row[key]}));
  return {row:copy(row),matchDecision:links[row.sourceRow]||'',targetId:target?.id||'',snapshot:target?profileSnapshot(target):null,candidates:candidates.map(c=>({id:c.id,name:c.name,phone:c.phone})),changes,problems,status:problems.length?'invalid':matchRequired?'match':target?(changes.length?'update':'unchanged'):'new'};
 });
}
export function commitImportReview(clients,review,accepted,meta,{id=()=>crypto.randomUUID(),at=new Date().toISOString()}={}){
 const selected=review.filter(r=>accepted.includes(r.row.sourceRow));
 if(!selected.length)throw Error('Select at least one row.');
 if(selected.some(r=>!['new','update','unchanged'].includes(r.status)))throw Error('Resolve invalid or unmatched rows first.');
 const links=Object.fromEntries(review.filter(r=>r.targetId||r.matchDecision).map(r=>[r.row.sourceRow,r.targetId||r.matchDecision]));
 const fresh=reviewMappedRows(review.map(r=>r.row),clients,links);
 for(const item of selected){const now=fresh.find(r=>r.row.sourceRow===item.row.sourceRow);if(now.status!==item.status||now.targetId!==item.targetId||now.snapshot!==item.snapshot||JSON.stringify(now.changes)!==JSON.stringify(item.changes))throw Error('Client data changed after review. Review the file again.');}
 const batchId=id(),next=copy(clients),usedIds=new Set(next.map(c=>c.id));
 for(const item of selected){
  let index=next.findIndex(c=>c.id===item.targetId);
  if(item.status==='new'){const clientId=item.row.id||'CL-'+id();if(usedIds.has(clientId))throw Error('Client ID already exists. Review the file again.');usedIds.add(clientId);next.push({...newImportedClient(item.row,clientId),recordNumber:item.row.recordNumber||''});index=next.length-1;}
  const c=next[index];if(!c)throw Error('Client no longer exists.');
  const entry={batchId,filename:meta.filename,at,sourceRow:item.row.sourceRow,status:item.status,matchDecision:item.matchDecision,changes:copy(item.changes),mapping:copy(meta.mapping||{}),totalRows:review.length,acceptedRows:selected.length};
  next[index]={...c,...Object.fromEntries(item.changes.map(d=>[d.key,d.after])),importHistory:[...(c.importHistory||[]),entry]};
 }
 return next;
}
export function importBatches(clients){
 const batches=new Map();for(const c of clients)for(const entry of c.importHistory||[]){if(!batches.has(entry.batchId))batches.set(entry.batchId,{...entry,entries:[]});batches.get(entry.batchId).entries.push({...entry,clientId:c.id,name:c.name});}
 return [...batches.values()].sort((a,b)=>b.at.localeCompare(a.at));
}
