import {validDate} from '../case/activityExit.js';
export function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell=''}else cell+=c}
 if(quoted)throw Error('A CSV quoted field is not closed.');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);return rows;
}
const normalize=v=>String(v||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
export const importFields={name:['name','clientname','fullname'],phone:['phone','phonenumber','telephone'],email:['email','emailaddress'],address:['address','streetaddress'],unit:['unit','apt'],city:['city'],state:['state'],zip:['zip','zipcode'],needs:['needs','currentneeds'],intakeDate:['intakedate','firstservicedate'],program:['program']};
export function importRows(text,filename){
 if(filename.toLowerCase().endsWith('.json')){const data=JSON.parse(text);if(!Array.isArray(data))throw Error('JSON must contain an array of client records.');return data.map(row=>Object.fromEntries(Object.keys(importFields).map(k=>[k,String(row[k]??'').trim()])))}
 const [headers,...rows]=parseCsv(text.replace(/^\uFEFF/,''));if(!headers)throw Error('The file is empty.');return rows.map(row=>{const result={};for(const [key,aliases] of Object.entries(importFields)){const index=headers.findIndex(h=>aliases.includes(normalize(h)));result[key]=index<0?'':String(row[index]||'').trim()}if(!result.name){const first=headers.findIndex(h=>normalize(h)==='firstname'),last=headers.findIndex(h=>normalize(h)==='lastname');result.name=[row[first],row[last]].filter(Boolean).join(' ')}return result});
}
export function reviewImport(rows,clients){
 const seen=[...clients];return rows.map((row,index)=>{let issue='';if(!row.name?.trim())issue='Name is required';if(row.intakeDate&&!validDate(row.intakeDate))issue='Use YYYY-MM-DD for intake date';const digits=s=>String(s||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');const duplicate=seen.find(c=>(digits(row.phone).length>=7&&digits(c.phone)===digits(row.phone))||(row.email&&c.email?.toLowerCase()===row.email.toLowerCase())||(c.name?.trim().toLowerCase()===row.name?.trim().toLowerCase()));if(duplicate&&!issue)issue='Possible duplicate — skipped';if(!issue)seen.push(row);return {...row,row:index+2,issue}});
}
export function newImportedClient(row,id){const fields=Object.fromEntries(Object.keys(importFields).map(k=>[k,row[k]||'']));return {...fields,id,employment:'Unknown',status:'Job Searching',docs:[],appointments:[],visits:[],cases:[]}}
