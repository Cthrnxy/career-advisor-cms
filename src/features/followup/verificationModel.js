import schema from '../enrollment/followupSchema.json' with {type:'json'};
export const SHARED_FIELDS={p1w9:'note',p1w10:'employer',p1w15:'position',p1w17:'hourlyWage',p1w18:'weeklyHours',p1w32:'date'};
export const ROUND_FIELDS=['date','note','file','employment','employer','position','hourlyWage','weeklyHours','nextContactDate'];
export function normalizeVerificationDate(value){
 if(!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value||''))return value;
 const [month,day,year]=value.split('/');return `${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
}
export function sharedRound(round={}){
 const next={...round};for(const [key,name] of Object.entries(SHARED_FIELDS))if(next[name]===undefined&&round.verificationFields?.[key]!==undefined)next[name]=name==='date'?normalizeVerificationDate(round.verificationFields[key]):round.verificationFields[key];return next;
}
export function verificationValues(client,round,index){
 const values=Object.fromEntries(schema.map(f=>[f.key,f.type==='CheckBox'?false:'']));Object.assign(values,round.verificationFields);
 for(const [key,name] of Object.entries(SHARED_FIELDS))if(round[name]!==undefined)values[key]=round[name]??'';
 values.p1w1=client.name;for(let i=0;i<4;i++)values[`p1w${i+2}`]=i===index;
 if(round.attempts)for(let i=0;i<3;i++)values[`p1w${i+6}`]=round.attempts[i]?.date||'';
 return values;
}
export function changeVerification(round,key,value){
 const fields={...round.verificationFields,[key]:value};
 for(const pair of [['p1w20','p1w21'],['p1w22','p1w23'],['p1w24','p1w25'],['p1w26','p1w27']])if(value&&pair.includes(key))fields[pair.find(k=>k!==key)]=false;
 return {...round,verificationFields:fields,...(SHARED_FIELDS[key]?{[SHARED_FIELDS[key]]:key==='p1w32'?normalizeVerificationDate(value):value}:{})};
}
export const followupDraftSnapshot=draft=>JSON.stringify({fields:ROUND_FIELDS.map(k=>draft[k]??''),verificationFields:Object.entries(draft.verificationFields||{}).sort(([a],[b])=>a.localeCompare(b))});
