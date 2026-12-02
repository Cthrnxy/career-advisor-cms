import programs from './noteActivities.json' with {type:'json'};
export {programs};
import {validDate} from '../case/activityExit.js';
import {asDate,holidayName,addDays} from '../calendar/workdayModel.js';
export const noteCategories=['General','Intake','Enrollment','Phone call','Appointment','Job search','Documents','Training','Employment','Exit','Follow-up'];
export const noteSnapshot=r=>JSON.stringify((r.caseNotes||[]).filter(n=>!n.archived).map(n=>({id:n.id,date:n.date,text:n.text,counselor:n.counselor,category:n.category||'General',track:n.track||'',activity:n.activity||'',section:n.section||'',revision:n.revision||1})));
export function saveNote(record,draft,at=new Date().toISOString()){
 if(!validDate(draft.date)||!draft.text.trim()||!draft.counselor.trim())throw Error('Enter a valid activity date, counselor and note.');
 if(!noteCategories.includes(draft.category||'General'))throw Error('Choose a note category.');
 if(draft.activity&&!programs[draft.track]?.activities[draft.activity])throw Error('Choose an activity for the selected note program.');
 const old=(record.caseNotes||[]).find(n=>n.id===draft.id);if(draft.id&&!old)throw Error('This note no longer belongs to this Case. Reopen the current note.');if(old?.archived)throw Error('Restore the archived note before editing.');
 if(old&&(old.revision||1)!==(draft.revision||1))throw Error('This note changed. Reopen it before saving.');
 let date=draft.date;while([0,6].includes(asDate(date).getDay())||holidayName(date))date=addDays(date,1);
 const next={...draft,date,category:programs[draft.track]?.activities[draft.activity]?.category||draft.category||'General',section:programs[draft.track]?.activities[draft.activity]?.section||'',id:old?.id||crypto.randomUUID(),enrollmentId:record.id,reviewed:false,revision:(old?.revision||0)+1,updatedAt:at,history:[...(old?.history||[]),{at,action:'Saved draft',before:old?{date:old.date,text:old.text,counselor:old.counselor,category:old.category}:null,after:draft.text}]};
 return {...record,caseNotes:old?record.caseNotes.map(n=>n.id===old.id?next:n):[...(record.caseNotes||[]),next]};
}
export function reviewNotes(record,snapshot,at=new Date().toISOString()){
 const notes=(record.caseNotes||[]).filter(n=>!n.archived);if(!notes.length)throw Error('Add at least one note before review.');if(snapshot!==noteSnapshot(record))throw Error('Notes changed. Reopen Review All Notes and check the current text.');
 if(notes.some(n=>!validDate(n.date)||!n.text.trim()||!n.counselor?.trim()||[0,6].includes(asDate(n.date).getDay())||holidayName(n.date)))throw Error('Every reviewed note needs a business-day activity date, counselor and text.');
 return {...record,caseNotes:record.caseNotes.map(n=>n.archived?n:{...n,reviewed:true,reviewedAt:at,history:[...(n.history||[]),{at,action:'Reviewed',after:n.text}]})};
}
export function archiveNote(record,id,at=new Date().toISOString()){
 if(record.hold)throw Error('This Case is on hold; archive and restore are disabled.');
 return {...record,caseNotes:(record.caseNotes||[]).map(n=>n.id===id?{...n,archived:!n.archived,reviewed:false,revision:(n.revision||1)+1,history:[...(n.history||[]),{at,action:n.archived?'Restored as draft':'Archived',after:n.text}]}:n)};
}

export function orderedNotes(record){return (record.caseNotes||[]).filter(n=>!n.archived).sort((a,b)=>{if(a.track&&a.track===b.track&&programs[a.track]?.sections.length){const sections=programs[a.track].sections;return sections.indexOf(a.section)-sections.indexOf(b.section)||a.date.localeCompare(b.date)||Object.keys(programs[a.track].activities).indexOf(a.activity)-Object.keys(programs[b.track].activities).indexOf(b.activity)}return (a.category==='Follow-up')-(b.category==='Follow-up')||a.date.localeCompare(b.date)});}
