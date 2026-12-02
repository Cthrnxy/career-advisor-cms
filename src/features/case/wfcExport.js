import {captureFormRevision} from '../enrollment/formHistory.js';
import mapping from './wfcMapping.json' with {type:'json'};
import hashes from './wfcTemplates.json' with {type:'json'};
import schema201 from '../enrollment/original201Schema.json' with {type:'json'};
import schema999 from '../enrollment/original999Schema.json' with {type:'json'};
import {automaticValues,validFormDate} from '../enrollment/original201Model.js';
export const saveFormSnapshot=(record,previous=record)=>captureFormRevision(record,previous);
const iso=value=>{if(!validFormDate(value))return '';const t=String(value).trim();if(t.includes('-'))return t;const [m,d,y]=t.split('/');return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`};
export function buildWfcExport(client,record){
 const funding=String(record.form),is999=funding==='999',type=is999?'999':'201';
 if(!['201','501','999'].includes(funding))throw Error('Select a 201, 501 or 999 Case.');
 const raw=record.fields?.[is999?'original999':'original201'];
 if(!raw||!record.wfcSource?.savedAt||(is999&&record.fields.schema999Version!==1))throw Error('Open the application and Save Draft before exporting WFC JSON.');
 const baseline=record.fields?.[is999?'profile999':'profile201'];if(baseline&&Object.keys(baseline).some(k=>(client[k]||'')!==baseline[k]))throw Error('Client Profile changed. Open the application, review the Profile changes and Save Draft before exporting.');
 const answers=is999?raw:automaticValues(raw,record),schema=is999?schema999:schema201,spec=mapping[type],issues=[];
 const issue=(field,code,message,severity='manual')=>issues.push({severity,code,field,message});
 const text=k=>answers[k]===false||answers[k]==null?'':String(answers[k]).trim();
 const selected=k=>!!text(k);
 const choose=(map,field,array=false)=>{const list=[...new Set(Object.entries(map).filter(([k])=>selected(k)).map(([,v])=>v))];if(!array&&list.length>1){issue(field,'conflicting_answers','Choose only one answer in the saved application.','blocking');return ''}return array?list:list[0]||''};
 const gradeMap={p2w6:'No School Grades Completed',p2w9:'12th Grade - No Diploma',p2w10:'High School Diploma',p2w11:'GED or Equivalent',p2w12:'Certificate of Attendance/Completion',p2w13:'Post-Secondary Technical or Vocational Certificate',p2w14:'Some College, No Degree',p2w15:"Associate's Degree (AA,AS)",p2w16:"Bachelor's Degree (BA, BS)",p2w17:"Degree Beyond a Bachelor's Degree (MA, MS, PhD)"};
 function value(rule,path){
  if(rule.kind==='constant')return rule.value;
  if(rule.kind==='text'||rule.kind==='county'){const v=rule.keys.map(text).find(Boolean)||'';return rule.kind==='county'&&v&&!/ county$/i.test(v)?v+' County':v;}
  if(rule.kind==='choice'){const v=choose(rule.map,path);return rule.array?(v?[v]:[]):v;}
  if(rule.kind==='multi')return choose(rule.map,path,true);
  if(rule.kind==='date'){const parts=rule.keys.map(text);if(!parts.some(Boolean))return '';const result=iso(parts.join('/'));if(!result)issue(path,'invalid_date','Review the complete date in the application.');return result;}
  if(rule.kind==='ssn'){const v=rule.keys.map(text).join('').replace(/\D/g,'');if(!v)return '';if(v.length!==9){issue(path,'invalid_ssn','Review all nine Social Security Number digits.');return ''}return v.slice(0,3)+'-'+v.slice(3,5)+'-'+v.slice(5);}
  if(rule.kind==='grade999'){const opts=Object.entries(gradeMap).filter(([k])=>selected(k)).map(([,v])=>v),written=text('p2w7')||text('p2w8');if(written){const n=Number(written.match(/\d+/)?.[0]);if(n>=1&&n<=12)opts.push(`${n}${n===1?'st':n===2?'nd':n===3?'rd':'th'} Grade`);else issue(path,'invalid_grade','Review the written grade level.');}if(opts.length>1){issue(path,'conflicting_answers','Choose one highest grade or degree.','blocking');return ''}return opts[0]||'';}
  throw Error('Unsupported WFC mapping: '+rule.kind);
 }
 const sections={};for(const [section,fields] of Object.entries(spec)){if(section==='_required')continue;sections[section]={};for(const [key,rule] of Object.entries(fields)){const v=value(rule,section+'.'+key);if(v!==''&&v!=null&&(!Array.isArray(v)||v.length))sections[section][key]=v;}}
 const date=iso(record.enrollmentDate||'');if(date)sections.application.application_date=date;else if(record.enrollmentDate)issue('application.application_date','invalid_date','Review Enrollment Date in Case Summary.');
 const [first,...last]=(client.name||'').trim().split(/\s+/);
 for(const [key,profile] of [['first_name',first],['last_name',last.join(' ')]]){const saved=sections.identity[key];if(saved&&profile&&saved.toLowerCase()!==profile.toLowerCase())issue('identity.'+key,'identity_conflict','Client Profile and saved application names differ. Review and save before export.','blocking');if(!saved&&profile)sections.identity[key]=profile;}
 if(is999){if(!sections.income_benefits.public_benefits)sections.income_benefits.public_benefits=['None Selected'];issue('release_of_information','manual_attachment','Attach the signed Release of Information manually on WFC.');}
 else{
  for(const key of ['p3w5','p8w4'])if(text(key)&&date&&iso(text(key))!==date){issue('application.application_date','application_date_conflict','Enrollment Date differs from the saved Application Date.','blocking');break;}
  if(sections.application.application_type!==(funding==='501'?'Dislocated Worker Application':'Adult Application'))issue('application.application_type','unsupported_application_type','Application type does not match Case funding.','blocking');
  for(const [s,k] of [['address','public_housing'],['farmworker','eligible_wioa_167'],['veteran','active_duty_spouse'],['veteran','homeless_veteran']])if(!sections[s][k])sections[s][k]='No';
  if(!sections.citizenship.status&&client.citizenship?.toLowerCase()==='us citizen')sections.citizenship.status='Citizen of U.S. or U.S. Territory';
  const ui={'Yes, Claimant, referred by WPRS':'Eligible claimant referred by WPRS','Yes, Claimant, not referred by WPRS':'Eligible claimant not referred by WPRS','Yes, Exhaustee of benefits':'Exhaustee','No, Neither Claimant nor Exhaustee':'Neither claimant or exhaustee','Not Applicable':'Not Applicable'};
  const school={'In-school, High School or less':'In-school, H.S. or less','In-school, Alternative School':'In-school, Alternative School','In-school, Postsecondary School':'In-school, Post-H.S.','Not attending school, or H.S. Dropout':'Not attending school, H.S. Dropout','Not attending school, H.S. Graduate or has a recognized equivalent.':'Not attending school, H.S. Graduate'};
  if(ui[sections.layoff.unemployment_compensation])sections.participation.ui_eligibility=ui[sections.layoff.unemployment_compensation];
  if(school[sections.education.school_status])sections.participation.school_status=school[sections.education.school_status];
  for(const k of ['employment_status','ui_eligibility','school_status','date'])if(!sections.participation[k])issue('participation.'+k,'participation_snapshot_required','Review this participation field on WFC.');
  if(sections.citizenship.alien_registration_number&&!sections.citizenship.alien_expiration_date)issue('citizenship.alien_expiration_date','missing_conditional','Review whether this document requires an expiration date.');
 }
 for(const [path,label] of Object.entries(spec._required)){const [s,k]=path.split('.');if(!sections[s][k])issue(path,'missing_required',`${label} is missing; complete or review it on WFC.`);}
 const mapped=schema.fields.filter(f=>is999?(f.page===1||(f.page===2&&Number(f.key.split('w')[1])<=34)):(f.page<=8&&!['Signature','Button'].includes(f.type))).map(f=>f.key),answered=schema.fields.filter(f=>selected(f.key)).map(f=>f.key);
 return {format:'workforce-central-autofill',schema_version:is999?1:2,mapping_version:is999?'general-fund-999-v1':`wioa-${funding}-v1`,export_id:crypto.randomUUID(),exported_at:new Date().toISOString(),target:{site:'wfc.ajwi.com',filing_type:`general_fund_${funding}`,path:'/Clients/WIA/GroupForms.aspx',query:{gid:'4',type:is999?'12':'WIOA'}},client:{internal_id:client.id,record_number:String(client.recordNumber||client.id),display_name:[sections.identity.first_name,sections.identity.last_name].filter(Boolean).join(' ')},enrollment:{id:record.id,funding,program:record.program||'',track:record.track||''},source:{form_id:record.id,revision:record.wfcSource.revision,template_key:'master_'+type,template_hash:hashes[type],status:'draft',saved_at:record.wfcSource.savedAt},sections,issues,source_coverage:{inventory_fields:schema.fields.length,mapped_fields:mapped.length,out_of_scope_fields:schema.fields.length-mapped.length,answered_fields:answered.length,mapped_answered_fields:answered.filter(k=>mapped.includes(k)).length,out_of_scope_answered_fields:answered.filter(k=>!mapped.includes(k)).length}};
}
