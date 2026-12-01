import {caseReadiness} from './caseFiles.js';
export function recordApplicationNumber(record,applicationNumber){
 const number=String(applicationNumber||'').trim();
 if(number&&!record.exportedAt&&!record.enrolled)throw new Error('Complete and export the application before adding its application number.');
 if(record.enrolled&&!number)throw new Error('An Enrolled Case must retain its application number.');
 const enrolled=Boolean(record.enrolled||(record.exportedAt&&number));
 if(!enrolled)return {...record,applicationNumber:number,enrolled};
 const at=new Date().toISOString(),taskSchedule={...record.taskSchedule},taskHistory=[...(record.taskHistory||[])];
 for(const [key,date] of Object.entries(taskSchedule))if(date&&!(record.workflowActions||[]).some(a=>a.taskKey===key)&&/^workflow:(registered_checkin|approval_check_29|approval_check_30):/.test(key)){
  taskHistory.push({at,taskKey:key,action:'Retired after enrollment',from:date,to:null,detail:'Government Application Number recorded. Task was not marked completed.'});taskSchedule[key]=null;
 }
 const workflow={...record.workflow,stage:'Enrolled'};
 const workflowHistory=record.workflow?.stage==='Enrolled'?record.workflowHistory:[...(record.workflowHistory||[]),{at,action:'Application Number recorded',before:record.workflow||null,after:workflow}];
 return {...record,applicationNumber:number,enrolled,workflow,workflowHistory,taskSchedule,taskHistory};
}
export function recordSuccessfulExport(record,{artifactId,completed,official},now=new Date().toISOString()){
 if(!artifactId||!completed||!official)throw new Error('A completed official application export is required.');
 if(['201','501','999'].includes(String(record.form))&&caseReadiness(record).length)throw new Error('Case evidence and signatures are incomplete.');
 return {...record,exportedAt:now,exportArtifactId:artifactId};
}
