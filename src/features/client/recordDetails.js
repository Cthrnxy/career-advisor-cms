import {validDate} from '../case/dates.js';
export function saveRecordDetails(client,draft,clients,at=new Date().toISOString()){
 const recordNumber=String(draft.recordNumber||'').trim(),origin=draft.intakeOrigin||'new',citizenship=draft.citizenship||'',date=draft.historicalIntakeDate||'';
 if(!['new','historical'].includes(origin))throw Error('Choose a new or historical intake.');
 if(date&&!validDate(date))throw Error('Enter a valid original intake date.');
 if(!['','US citizen','Non-US citizen'].includes(citizenship))throw Error('Choose a citizenship status.');
 if(recordNumber&&clients.some(c=>c.id!==client.id&&c.recordNumber===recordNumber))throw Error('This client record number is already in use.');
 const next={recordNumber,intakeOrigin:origin,historicalIntakeDate:origin==='historical'?date:'',citizenship};
 return {...client,...next,recordHistory:[...(client.recordHistory||[]),{at,action:'Record details updated',before:Object.fromEntries(Object.keys(next).map(k=>[k,client[k]||''])),after:next}]};
}
