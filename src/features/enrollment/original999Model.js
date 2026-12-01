import schema from './original999Schema.json' with {type:'json'};
import {caseReadiness} from '../case/caseFiles.js';
import {validFormDate} from './original201Model.js';
export {schema};
export const profileKeys={name:['p5w1','p6w2','p7w1'],phone:['p1w16','p7w2'],email:['p1w18','p7w3'],address:['p1w11'],unit:['p1w12'],city:['p1w13'],state:['p1w14'],zip:['p1w15']};
export const profileSnapshot=client=>Object.fromEntries(Object.keys(profileKeys).map(k=>[k,client[k]||'']));
export function applyProfile(values,profile,keys=Object.keys(profileKeys)){
 const next={...values};for(const key of keys)for(const field of profileKeys[key])next[field]=profile[key]||'';
 if(keys.includes('name')){const [first,...last]=(profile.name||'').trim().split(/\s+/);next.p1w1=first||'';next.p1w2=last.join(' ')}return next;
}
export function initialOriginalValues(record,client){
 const saved=record.fields?.original999;
 if(saved&&record.fields?.schema999Version===1)return {...saved};
 const next=applyProfile({},profileSnapshot(client));next.p2w37='SHE';
 const old=record.fields?.enrollmentEditor||{};
 for(const [name,key] of Object.entries({firstName:'p1w1',lastName:'p1w2',phone:'p1w16',email:'p1w18',address:'p1w11',city:'p1w13',state:'p1w14',zip:'p1w15',familySize:'p2w27',annualIncome:'p2w28'}))if(old[name]!==undefined)next[key]=old[name];
 // Migrate the earlier imported-template draft without copying one ambiguous date to every page.
 if(saved)for(const f of schema.fields){if(saved[f.key]!==undefined)next[f.key]=saved[f.key];else if(saved[f.name]!==undefined&&schema.fields.filter(x=>x.name===f.name).length===1)next[f.key]=saved[f.name];else if(f.type==='RadioButton'&&saved[f.name])next[f.key]=saved[f.name]===f.on;}
 Object.assign(next,record.fields?.prefill999||{});
 for(const k of profileKeys.name)next[k]=[next.p1w1,next.p1w2].filter(Boolean).join(' ');next.p7w2=next.p1w16;next.p7w3=next.p1w18;
 return next;
}
export const singleGroups=[['p1w26','p1w27','p1w28','p1w29','p1w30','p1w31','p1w32','p1w33'],['p1w35','p1w36','p1w37','p1w38','p1w39','p1w40'],['p1w42','p1w43','p1w44','p1w45','p1w46','p1w47'],['p2w1','p2w2','p2w3','p2w4','p2w5'],['p2w6','p2w9','p2w10','p2w11','p2w12','p2w13','p2w14','p2w15','p2w16','p2w17'],['p2w18','p2w19','p2w20','p2w21','p2w22']];
export const automaticValues=values=>({...values});
export function updateOriginal(values,field,value){
 const next={...values,[field.key]:value};
 if(value){for(const peer of schema.fields.filter(f=>field.group&&f.group===field.group&&f.key!==field.key))next[peer.key]=false;for(const group of singleGroups.filter(g=>g.includes(field.key)))for(const key of group)if(key!==field.key)next[key]=false;}
 if(['p1w1','p1w2'].includes(field.key))for(const k of profileKeys.name)next[k]=[next.p1w1,next.p1w2].filter(Boolean).join(' ');
 const shared=schema.shared[field.key];if(shared)for(const [key,v] of Object.entries(schema.shared))if(shared===v)next[key]=value;
 return next;
}
export function originalIssues(values,record,reviewed={}){
 const issues=[];const add=(key,message)=>issues.push({key,page:schema.fields.find(f=>f.key===key)?.page||1,message});
 const need=(key,label)=>{if(!String(values[key]??'').trim())add(key,`${label} is required.`)};
 for(const [k,label] of [['p1w1','First name'],['p1w2','Last name'],['p1w11','Address'],['p1w13','City'],['p1w14','State'],['p1w15','ZIP']])need(k,label);
 if(!values.p1w16&&!values.p1w18)add('p1w16','Enter a phone number or email.');
 const dob=[values.p1w3,values.p1w4,values.p1w5];if(dob.some(Boolean)&&!validFormDate(dob.join('/')))add('p1w3','Enter a valid complete date of birth.');
 const ssn=[values.p1w6,values.p1w7,values.p1w8];if(ssn.some(Boolean)&&!/^\d{3}-\d{2}-\d{4}$/.test(ssn.join('-')))add('p1w6','Enter all three SSN parts (3, 2 and 4 digits).');
 const groups=[...singleGroups,...[...new Set(schema.fields.map(f=>f.group).filter(Boolean))].map(g=>schema.fields.filter(f=>f.group===g).map(f=>f.key))];
 for(const group of groups)if(group.filter(k=>values[k]).length>1)add(group[0],'Choose only one option in this group.');
 for(const [choice,key] of [['p1w33','p1w34'],['p1w40','p1w41'],['p1w46','p1w48'],['p7w17','p7w18'],['p7w25','p7w26'],['p2w49','p2w50']])if(values[choice])need(key,'Explanation');
 for(const key of [...Object.values(schema.signingDates),'p8w2','p8w4','p8w6','p8w8'])if(values[key]&&!validFormDate(values[key]))add(key,'Enter a valid date using MM/DD/YYYY or YYYY-MM-DD.');
 for(const f of schema.fields.filter(f=>f.type==='Signature'))if(values['apply-'+f.key]){if(!record.signatureFiles?.[f.role]?.blobKey)add(f.key,'Select a saved signature for this role.');need(schema.signingDates[f.key],'Signing date');}
 for(const missing of caseReadiness(record))add('p1w1',`Case is missing ${missing}.`);
 for(let page=1;page<=8;page++)if(!reviewed[page])issues.push({key:'review-'+page,page,message:`Review all applicable fields on ${schema.titles[page-1]}.`});
 return issues;
}
