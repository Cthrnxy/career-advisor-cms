import {noteCategories,programs} from './noteModel.js';
const clean=v=>String(v||'').replace(/\s+/g,' ').trim().replace(/\.+$/,'');
const sentence=v=>{const s=clean(v);return s?(s[0].toUpperCase()+s.slice(1)+'.').replace(/\bparticipant\b/gi,'Participant'):''};
const introductions={'Intake':'Met with the Participant for intake preparation.','Enrollment':'Met with the Participant regarding program enrollment.','Phone call':'Contacted the Participant by phone.','Appointment':'Met with the Participant for a scheduled appointment.','Job search':'Met with the Participant to discuss job-search activities.','Documents':'Assisted the Participant with case documents.','Training':'Met with the Participant regarding training activities.','Employment':'Met with the Participant regarding an employment update.','Exit':'Met with the Participant to discuss exit after employment.','Follow-up':'Contacted the Participant for a scheduled follow-up.','General':'Met with the Participant.'};
function njc(activity,c){
 switch(activity){
 case 'Eligibility and enrollment':return `Client submitted all the appropriate documents to determine eligibility for the ${{'999':'general fund program','201':'WIOA Adult program','501':'WIOA Dislocated Worker program'}[c.funding]||'selected NJC program'}.`;
 case 'Career goal and job-search plan':return `Met with the Participant to discuss employment goals.${c.initial_job_goal?` The Participant identified ${c.initial_job_goal} as the current job goal.`:''} We developed a job-search plan and reviewed the next steps.`;
 case 'Job-search assistance':return `Provided job-search assistance${c.initial_job_goal?` for ${c.initial_job_goal} opportunities`:''}. Reviewed current leads, application steps, and employer follow-up with the Participant.`;
 case 'Employer contact and interview preparation':return 'Met with the Participant regarding employer outreach. Reviewed role expectations, practiced responses to common interview questions, and discussed follow-up steps.';
 case 'Employment start':{const details=[c.position&&`as ${c.position}`,c.employer&&`with ${c.employer}`,c.employment_date&&`on ${c.employment_date}`,c.hourly_wage&&`at ${c.hourly_wage} per hour`].filter(Boolean);return `The Participant reported starting employment${details.length?' '+details.join(' '):''}. Reviewed employment-verification requirements.`;}
 case 'Employment verification requested':return 'Requested a paystub or other approved employment verification from the Participant. Reviewed how to submit the document and the next follow-up step.';
 case 'Exit after employment':return `Reviewed the Participant's employment verification and discussed exit with employment.${c.first_followup_month?` The first quarterly follow-up is scheduled for ${c.first_followup_month}.`:''}`;
 case 'Quarterly follow-up':return 'Contacted the Participant for a scheduled quarterly follow-up. Reviewed current employment status and any support needed to maintain employment.';
 default:return '';
 }
}
// General and NJC wording ported from pinned original note_drafting.py.
// CNA/HHA specialized training narratives are intentionally not approximated here.
export function draftNoteText({category='General',facts='',outcome='',nextAction='',activity='',context={}}){
 if(!noteCategories.includes(category))throw Error('Choose a note category.');
 if(activity&&!programs.NJC.activities[activity])throw Error('Choose a listed NJC activity.');
 if(!clean(facts)&&!activity)throw Error('Enter brief facts about what happened before creating a draft.');
 const c=Object.fromEntries(Object.entries(context).map(([k,v])=>[k,clean(v)]).filter(([,v])=>v));
 const parts=[activity?njc(activity,c):introductions[category],sentence(facts)];
 if(!activity&&category==='Enrollment'){const details=[c.program,c.funding].filter(Boolean);if(details.length)parts.push(`The recorded enrollment context is ${details.join(' / ')}.`);}
 else if(!activity&&['Employment','Exit'].includes(category)){if(c.employer&&c.position)parts.push(`The recorded employment is ${c.position} with ${c.employer}.`);else if(c.employer)parts.push(`The recorded employer is ${c.employer}.`);}
 if(clean(outcome))parts.push('Outcome: '+sentence(outcome));if(clean(nextAction))parts.push('Next action: '+sentence(nextAction));
 return parts.filter(Boolean).join(' ').replace(/(?:^|\s+)The recorded training program is [^.]*\./gi,' ').replace(/\s+/g,' ').trim();
}
