// Apply only locally changed values to the most recently persisted snapshot.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const keyed=a=>Array.isArray(a)&&a.every(x=>object(x)&&typeof x.id==='string')&&new Set(a.map(x=>x.id)).size===a.length;
export function mergeClientChanges(base,next,latest){
 if(same(base,next))return latest;
 if(same(base,latest))return next;
 if(keyed(base)&&keyed(next)&&keyed(latest)){
  const old=new Map(base.map(x=>[x.id,x])),wanted=new Map(next.map(x=>[x.id,x]));
  const result=latest.filter(x=>!old.has(x.id)||wanted.has(x.id)).map(x=>wanted.has(x.id)?mergeClientChanges(old.get(x.id),wanted.get(x.id),x):x);
  const present=new Set(latest.map(x=>x.id));for(const x of next)if(!present.has(x.id)&&!old.has(x.id))result.push(x);
  return result;
 }
 if(object(base)&&object(next)&&object(latest)){
  const result={...latest};for(const key of new Set([...Object.keys(base),...Object.keys(next)])){
   if(same(base[key],next[key]))continue;
   if(!(key in next))delete result[key];else result[key]=mergeClientChanges(base[key],next[key],latest[key]);
  }return result;
 }
 return next;
}
export function caseWindowUrl(location,clientId,caseId){const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('caseWindow','1');url.searchParams.set('client',clientId);url.searchParams.set('case',caseId);return url.href}
export function readWorkspaceRoute(search){const p=new URLSearchParams(search);return {detached:p.get('caseWindow')==='1',clientId:p.get('client'),caseId:p.get('case')}}
