import useSharedClients from './features/workspace/useSharedClients.js';
import {caseWindowUrl,readWorkspaceRoute} from './features/workspace/clientSync.js';
import {getCaseStatus} from './caseWorkflow.js';
import ApplicationTools from './features/settings/ApplicationTools.jsx';
import {menuContext} from './features/desktopMenu/menuModel.js';
import HistoryMigration from './features/calendar/HistoryMigration.jsx';
import RecordDetails from './features/client/RecordDetails.jsx';
import NoteDrafting from './features/notes/NoteDrafting.jsx';
import SignedCopies from './features/enrollment/SignedCopies.jsx';
import TaskHistory from './features/calendar/TaskHistory.jsx';
import NoteManagement from './features/notes/NoteManagement.jsx';
import DocumentHistory from './features/documents/DocumentHistory.jsx';
import FormHistory from './features/enrollment/FormHistory.jsx';
import ClientImport from './features/imports/ClientImport.jsx';
import CaseNotes from './features/notes/CaseNotes.jsx';
import AccountSettings from './features/settings/AccountSettings.jsx';
import WorkflowPanel from './features/calendar/WorkflowPanel.jsx';
import Original999Editor from './features/enrollment/Original999Editor.jsx';
import {saveFormSnapshot} from './features/case/wfcExport.js';
import WfcExportDialog from './features/case/WfcExportDialog.jsx';
import HomeActivity from './features/home/HomeActivity.jsx';
import FollowupRecords from './features/followup/FollowupRecords.jsx';
import FollowupPanel from './features/followup/FollowupPanel.jsx';
import ActivityExit from './features/case/ActivityExit.jsx';
import {prefillSources,prefillCase,commonAnswerFields} from './features/enrollment/casePrefill.js';
import {fileStore} from './features/documents/fileStore.js';
import {validateFile} from './features/documents/documentModel.js';
import React,{useEffect,useState,useRef} from 'react';
import CaseAttachments from './features/case/CaseAttachments.jsx';
import ExitWorkspace from './features/case/ExitWorkspace.jsx';
import CaseSummary from './features/case/CaseSummary.jsx';
import CalendarPage from './features/calendar/CalendarPage.jsx';
import EventEditor from './features/calendar/EventEditor.jsx';
import {workdayEvents} from './features/calendar/workdayModel.js';
import CaseTaskSchedule from './features/calendar/CaseTaskSchedule.jsx';
import {rescheduleWorkday} from './features/calendar/workdayModel.js';
import AppointmentPanel from './features/calendar/AppointmentPanel.jsx';
import {completeAppointment} from './features/calendar/calendarModel.js';
import FormSignatures from './features/enrollment/FormSignatures.jsx';
import Original201Editor from './features/enrollment/Original201Editor.jsx';
import HomeDashboard from './features/home/HomeDashboard.jsx';
import CaseList from './features/home/CaseList.jsx';
import ClientProfile from './features/client/ClientProfile.jsx';
import ClientFiles from './features/documents/ClientFiles.jsx';
import {followupCount} from './caseWorkflow.js';
import HomepageSettings from './features/settings/HomepageSettings.jsx';
import {DEFAULT_HOME_SETTINGS,normalizeHomeSettings} from './homeSettings.js';
import BreadcrumbNav from './layouts/BreadcrumbNav.jsx';
import {getRouteId,getRouteLabel,pushNavigationHistory} from './layouts/navigation.js';
import {demoClients,getStatus,makeCase,DOCUMENT_TYPES,uid} from './data.js';
const STORE='career-advisor-cms-synthetic-v01';
const HOME_SETTINGS_STORE='career-advisor-cms-home-preferences-v01';
const loadHomeSettings=()=>{try{return normalizeHomeSettings(JSON.parse(localStorage.getItem(HOME_SETTINGS_STORE)))}catch{return normalizeHomeSettings(DEFAULT_HOME_SETTINGS)}};
const load=()=>{try{const saved=JSON.parse(localStorage.getItem(STORE));if(!Array.isArray(saved))return demoClients;const known=new Set(saved.map(c=>c.id));return [...saved,...demoClients.filter(c=>!known.has(c.id))]}catch{return demoClients}};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function Button({children,onClick,kind='secondary',disabled=false}){return <button type="button" onClick={onClick} className={'btn '+kind} disabled={disabled}>{children}</button>}
function Card({title,action,children}){return <section className="card"><div className="card-head"><h2>{title}</h2>{action}</div>{children}</section>}
function Label({text,value}){return <div className="label-value"><span>{text}</span><strong>{value||'—'}</strong></div>}
function Input({label,value,onChange,type='text',placeholder=''}){return <label className="input"><span>{label}</span><input type={type} value={value||''} onChange={e=>onChange(e.target.value)} onInput={type==='date'?e=>onChange(e.currentTarget.value):undefined} placeholder={placeholder}/></label>}
function FormRows({items}){return <div className="field-grid">{items.map(([k,v])=><Label key={k} text={k} value={v}/>)}</div>}
function App(){
const[clients,setClients]=useSharedClients(STORE,load);
const [workspaceRoute]=useState(()=>readWorkspaceRoute(window.location.search));
const detached=workspaceRoute.detached;
const caseWindows=useRef(new Map());
const[caseAttachmentsOpen,setCaseAttachmentsOpen]=useState(false);
const utilityRef=useRef(null),notesRef=useRef(null),notesSectionRef=useRef(null);
const [menuSearch,setMenuSearch]=useState(null);
const followupRef=useRef(null),formEditorRef=useRef(null),allowEditorLeave=useRef(false);
const[pendingLeave,setPendingLeave]=useState(null);
const[formDirty,setFormDirty]=useState(false);
const deferEditorLeave=run=>{if(!allowEditorLeave.current&&formEditorRef.current?.isDirty()){setPendingLeave({run});return true}return false};
const[showAllActivities,setShowAllActivities]=useState(false);
const[homeSettings,setHomeSettings]=useState(loadHomeSettings);
const[screen,setScreen]=useState(()=>workspaceRoute.detached?'Case Detail':workspaceRoute.clientId?'Client Detail':'Home');
const[caseTab,setCaseTab]=useState('overview');
const[caseRound,setCaseRound]=useState(0);
const[clientId,setClientId]=useState(()=>workspaceRoute.clientId||'CL-1024');
const[caseId,setCaseId]=useState(()=>workspaceRoute.caseId||'case-201');
useEffect(()=>setShowAllActivities(false),[caseId]);
const[query,setQuery]=useState('');
const[clientListFilter,setClientListFilter]=useState('All');
const[sidebarCollapsed,setSidebarCollapsed]=useState(false);
const[routeHistory,setRouteHistory]=useState([]);
const[editing,setEditing]=useState(false);
const[profile,setProfile]=useState({});
const[modal,setModal]=useState('');
const[formChoice,setFormChoice]=useState('201');
const[fields,setFields]=useState({});
const[followSelection,setFollowSelection]=useState(null);
const[homeActivity,setHomeActivity]=useState(null);
const[exitRequest,setExitRequest]=useState(null);
const[documentName,setDocumentName]=useState('');
const[caseUpload,setCaseUpload]=useState(null);
const[caseUploading,setCaseUploading]=useState(false);
const[followupSource,setFollowupSource]=useState('existing');
const[message,setMessage]=useState('');
const[appointmentSelection,setAppointmentSelection]=useState(null);
const[personalTaskSelection,setPersonalTaskSelection]=useState(null);
const[personalTasks,setPersonalTasks]=useState(()=>{try{const saved=JSON.parse(localStorage.getItem('career-advisor-personal-tasks-v1'));return Array.isArray(saved)?saved:[]}catch{return []}});
useEffect(()=>localStorage.setItem('career-advisor-personal-tasks-v1',JSON.stringify(personalTasks)),[personalTasks]);

useEffect(()=>{try{localStorage.setItem(HOME_SETTINGS_STORE,JSON.stringify(homeSettings))}catch{}},[homeSettings]);
const client=clients.find(c=>c.id===clientId)||clients[0];
const current=client.cases.find(c=>c.id===caseId);

const ready=clients.filter(c=>c.status==='Ready for Enroll');
const show=m=>{if(m==='New Client'&&deferEditorLeave(()=>show(m)))return;setCaseUpload(null);setModal(m);setFields(['Visit Note','New Client','New Appointment'].includes(m)?{date:today()}:{});setDocumentName('')};
const [wfcExport,setWfcExport]=useState(null);
const exportWfc=(c,r)=>setWfcExport({client:c,record:r});
const flash=m=>{setMessage(m);setTimeout(()=>setMessage(''),3500)};
const changeClient=(id,fn)=>setClients(arr=>arr.map(c=>c.id===id?fn(c):c));
const changeCase=(fn)=>changeClient(client.id,c=>({...c,cases:c.cases.map(r=>r.id===caseId?fn(r):r)}));
const hasUnsavedProfile=()=>editing&&['name','phone','email','employment','status','program','address','unit','city','state','zip','needs'].some(k=>(profile[k]||'')!==(client[k]||''));
const routeChanged=(nextScreen,nextClientId,nextCaseId)=>getRouteId(nextScreen,nextClientId,nextCaseId)!==getRouteId(screen,clientId,caseId);
const confirmLeave=()=>{if(notesRef.current&&!notesRef.current.confirmLeave()){flash('Wait for the Case Notes export to finish.');return false;}if(utilityRef.current&&!utilityRef.current.confirmLeave())return false;if(followupRef.current&&!followupRef.current.confirmLeave())return false;return !hasUnsavedProfile()||window.confirm('You have unsaved changes in the client profile. Leave this page and discard those changes?')};
const switchView=(nextScreen,nextClientId=clientId,nextCaseId=caseId)=>{
  const changed=routeChanged(nextScreen,nextClientId,nextCaseId);
  if(changed&&deferEditorLeave(()=>switchView(nextScreen,nextClientId,nextCaseId)))return false;
  if(changed&&!confirmLeave())return false;
  if(changed){
    setRouteHistory(history=>pushNavigationHistory(history,{screen,clientId,caseId}));
    setFollowSelection(null);
    setEditing(false);
    setModal('');
  }
  setClientId(nextClientId);
  setCaseId(nextCaseId);
  setScreen(nextScreen);
  return true;
};
const goBack=()=>{
  if(deferEditorLeave(goBack))return false;
  const last=routeHistory.at(-1);
  if(!last)return switchView('Home');
  if(!confirmLeave())return false;
  setRouteHistory(history=>history.slice(0,-1));
  setFollowSelection(null);
  setEditing(false);
  setModal('');
  setClientId(last.clientId);
  setCaseId(last.caseId);
  setScreen(last.screen);
  return true;
};
const navigateBreadcrumb=item=>switchView(item.screen,item.clientId||clientId,item.caseId||caseId);
const previous=routeHistory.at(-1);
const previousClient=clients.find(c=>c.id===previous?.clientId);
const previousCase=previousClient?.cases.find(c=>c.id===previous?.caseId);
const backLabel=getRouteLabel(previous,previousClient,previousCase);
const openClient=id=>{if(detached){const url=new URL(window.location.href);url.search='';url.searchParams.set('client',id);window.open(url.href,'_blank','noopener');return}switchView('Client Detail',id)};
const openCaseWindow=(record,id=client.id)=>{const url=caseWindowUrl(window.location,id,record.id),name='cms-case-'+encodeURIComponent(id+'-'+record.id);let win=caseWindows.current.get(name);try{if(win&&!win.closed){win.focus();return}win=window.open('',name,'popup=yes,width=1440,height=960,resizable=yes,scrollbars=yes');if(!win){flash('Your browser blocked the Case window. Allow pop-ups for this site and try again.');return}caseWindows.current.set(name,win);if(win.location.href!==url){win.opener=null;win.location.replace(url)}win.focus()}catch{flash('Unable to open this Case window. Please allow pop-ups for this site.')}};
const openCase=(c,id=client.id)=>openCaseWindow(c,id);
const selectCaseTab=tab=>{if(deferEditorLeave(()=>selectCaseTab(tab))||!confirmLeave())return;setCaseTab(tab);if(screen==='Form Editor')setScreen('Case Detail')};
const startProfile=()=>{setProfile({...client});setEditing(true)};
const saveProfile=()=>{
 if(!profile.name?.trim()){flash('Name is required');return;}
 changeClient(client.id,c=>({...c,name:profile.name,phone:profile.phone,email:profile.email,employment:profile.employment,status:profile.status,program:profile.program,address:profile.address||'',unit:profile.unit||'',city:profile.city||'',state:profile.state||'',zip:profile.zip||'',needs:profile.needs||''}));
 setEditing(false);flash('Profile saved locally');
};
const createEnrollment=()=>{if(!fields.program?.trim()){flash('Program is required');return}const sources=prefillSources(client.cases);const source=sources.find(c=>c.id===(fields.prefillSource??sources[0]?.id));const c=prefillCase({...makeCase(formChoice),createdAt:new Date().toISOString(),program:fields.program.trim(),trainingRequired:formChoice==='999'&&!!fields.trainingRequired},source);changeClient(client.id,x=>({...x,cases:[c,...x.cases]}));setModal('');openCase(c);flash('New Draft Case created')};
const openFollowup=(index,record=current,id=client.id)=>setFollowSelection({clientId:id,caseId:record.id,index});
const followClient=clients.find(c=>c.id===followSelection?.clientId);
const followRecord=followClient?.cases.find(r=>r.id===followSelection?.caseId);
const openSearchResults=value=>{if(deferEditorLeave(()=>openSearchResults(value)))return;if(switchView('Clients')){setQuery(value);setClientListFilter('All')}};
const openExited=()=>switchView('Exited Cases');
useEffect(()=>{if(detached)document.title=current?client.name+' · '+current.form+' Application':'Case unavailable';},[detached,client.name,current?.form]);
const pageTitle=screen==='Documents'?client.name+' · Documents':screen==='Client Detail'?client.name:['Case Detail','Form Editor'].includes(screen)?client.name+' · '+current?.form+' Application':screen;
const casesForTable=(list)=> <div className="table-scroll"><table><thead><tr><th>Client</th><th>Form</th><th>App Date</th><th>App Number</th><th>Case Status</th><th>Action</th></tr></thead><tbody>{list.map(({c,r})=><tr key={c.id+r.id} onDoubleClick={()=>openCase(r,c.id)}><td>{c.name}</td><td>{r.form}</td><td>{r.applicationDate||'—'}</td><td>{r.applicationNumber||'—'}</td><td><span className="status">{getStatus(r)}</span></td><td><Button onClick={()=>openCase(r,c.id)}>Open</Button></td></tr>)}</tbody></table></div>;
const onMenuAction=id=>{
 switch(id){
 case 'new-client':show('New Client');break;
 case 'import':switchView('Client Import');break;
 case 'import-history':switchView('Import History');break;
 case 'save-profile':saveProfile();break;
 case 'save-form':if(formEditorRef.current?.isBusy?.()){flash('Wait for the form export to finish.');break;}formEditorRef.current?.save();break;
 case 'export-notes':if(notesSectionRef.current)notesSectionRef.current.open=true;notesRef.current?.exportPdf();break;
 case 'storage':switchView('Data Storage');break;
 case 'search':setMenuSearch(query);break;
 case 'migration':switchView('Migration Review');break;
 case 'staff-signatures':switchView('Staff Signatures');break;
 case 'overview':switchView(current?'Case Detail':'Client Detail');break;
 case 'notes':switchView('Case Notes');break;
 case 'schedule':switchView('Case Schedule');break;
 case 'history':switchView('Task History');break;
 case 'documents':switchView('Documents and Forms');break;
 case 'lock':window.dispatchEvent(new Event('cms-lock'));break;
 }
};
const desktopContext={...menuContext(screen,{editing,hasClient:!!client,hasCase:!!current}),blocked:!!(modal||pendingLeave||followSelection||appointmentSelection||personalTaskSelection||homeActivity||wfcExport||menuSearch!==null)};
if(detached&&(!clients.some(c=>c.id===workspaceRoute.clientId)||!current))return <main><h1>Case unavailable</h1><p>This Case no longer exists in this browser. Open it again from the client profile.</p></main>;
return <div className={'shell'+(detached?' detached-case':'')}>
{!detached&&<aside className={'sidebar '+(sidebarCollapsed?'collapsed':'')}>
<div className="sidebar-title"><span className="logo">▦</span>{!sidebarCollapsed&&<h2>Career Advisor</h2>}<button title={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} aria-label={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} className="sidebar-toggle" onClick={()=>setSidebarCollapsed(v=>!v)}>{sidebarCollapsed?'»':'«'}</button></div>
{!sidebarCollapsed&&<small>WORKSPACE</small>}
{[['⌂','Home'],['▤','Enroll Clients'],['♙','Clients'],['▦','Calendar'],['⚙','Settings']].map(([icon,name])=><button key={name} title={name} className={'nav '+(screen===name?'selected':'')} onClick={()=>{if(switchView(name)&&name==='Clients'){setQuery('');setClientListFilter('All')}}}><span className="nav-icon">{icon}</span>{!sidebarCollapsed&&<span>{name}</span>}</button>)}
<button title="Add New Client" className="nav outline" onClick={()=>show('New Client')}><span className="nav-icon">＋</span>{!sidebarCollapsed&&<span>Add New Client</span>}</button>
{!sidebarCollapsed&&<p className="sidebar-foot">CLIENT MANAGEMENT SYSTEM</p>}
</aside>}
<div className="work">

<main className={(['Case Detail','Form Editor'].includes(screen)?'case-workspace-main ':'')+(detached?'detached-case-main ':'')+(['Case Detail','Form Editor'].includes(screen)&&['enroll','exit','followup','notes'].includes(screen==='Form Editor'?'enroll':caseTab)?'case-form-main':'')}>
{!detached&&<BreadcrumbNav screen={screen} client={client} record={current} onNavigate={navigateBreadcrumb} onBack={goBack} backLabel={backLabel}/>}
{!['Home','Client Detail','Enrolled Cases','Follow-ups','Exited Cases','Settings','Calendar','Follow-up Detail','Case Notes'].includes(screen)&&<header className="page-head"><div><h1>{pageTitle}</h1></div><div className="actions">{['Case Detail','Form Editor'].includes(screen)&&current&&<span className="status">{getCaseStatus(current)}</span>}{['Case Detail','Form Editor'].includes(screen)&&current&&(screen==='Form Editor'||caseTab==='enroll')&&<details className="case-more"><summary>More</summary><div><Button onClick={()=>switchView('Form History')}>Version History</Button><Button onClick={()=>switchView('Signed Copies')}>Signed Copies</Button><Button onClick={()=>exportWfc(client,current)}>Export WFC JSON</Button><Button onClick={()=>setCaseAttachmentsOpen(true)}>Case Attachments</Button></div></details>}{screen==='Client Detail'&&<><Button onClick={startProfile}>Edit Profile</Button><Button kind="primary" onClick={()=>show('New Enrollment')}>+ Start New Enrollment</Button></>}</div></header>}
{['Case Detail','Form Editor'].includes(screen)&&current&&<nav className="case-workflow-nav" aria-label="Case sections">{[['overview','Overview'],['enroll','Enroll'],['activity','Activity'],['exit','Exit'],['followup','Follow-up'],['notes','Case Note']].map(([id,label])=><button key={id} className={(screen==='Form Editor'?'enroll':caseTab)===id?'active':''} aria-current={(screen==='Form Editor'?'enroll':caseTab)===id?'page':undefined} onClick={()=>selectCaseTab(id)}>{label}</button>)}</nav>}
{wfcExport&&<WfcExportDialog {...wfcExport} onClose={()=>setWfcExport(null)}/>}
{screen==='Home'&&<HomeDashboard clients={clients} onOpenClient={openClient} onOpenCase={openCase} onSearch={openSearchResults} onAddClient={()=>show('New Client')} onReady={()=>{if(switchView('Enroll Clients'))setQuery('')}} onExited={openExited} onEnrolled={()=>switchView('Enrolled Cases')} onFollowups={()=>switchView('Follow-ups')} onOpenFollowup={(r,id,index)=>openFollowup(index,r,id)} onOpenTaskFollowup={(r,id,index)=>{if(switchView('Follow-up Detail',id,r.id))setFollowSelection({clientId:id,caseId:r.id,index,fullPage:true})}} onOpenAppointment={(id,a)=>setAppointmentSelection({clientId:id,appointment:a})} onCalendar={()=>switchView('Calendar')} homeSettings={homeSettings} onActivity={task=>setHomeActivity({clientId:task.clientId,caseId:task.record.id,taskKey:task.taskKey})} onExit={task=>{if(switchView('Case Detail',task.clientId,task.record.id)){setCaseTab('exit');setExitRequest({caseId:task.record.id,token:Date.now()})}}} onCustomize={()=>switchView('Settings')}/>}
{['Enrolled Cases','Follow-ups','Exited Cases'].includes(screen)&&<CaseList mode={screen} clients={clients} onOpenFollowup={(r,id,index)=>openFollowup(index,r,id)} onOpenCase={openCase} onHome={()=>switchView('Home')}/>}

{screen==='Enroll Clients'&&<><Card title={'Ready for Enroll — Clients ('+ready.length+')'}>{ready.length?ready.map(c=><button key={c.id} className="ready-client-row" onClick={()=>openClient(c.id)}><span>{c.name}</span><span>›</span></button>):<p className="muted">No clients currently marked Ready for Enroll.</p>}</Card></>}

{screen==='Clients'&&<Card title={clientListFilter==='Exited'?'Exited Clients':'All Clients'} action={<Button onClick={()=>switchView('Client Import')}>Import Clients</Button>}>{clients.filter(c=> (clientListFilter!=='Exited'||c.cases.some(r=>getStatus(r)==='Exited')) && (!query.trim()||(c.name+' '+c.id+' '+(c.phone||'')+' '+c.cases.map(r=>r.applicationNumber).join(' ')).toLowerCase().includes(query.toLowerCase()))).map(c=><div key={c.id} className="item" onClick={()=>openClient(c.id)}>{c.name} · {c.id}<span>Open →</span></div>)}</Card>}
{screen==='Calendar'&&<CalendarPage onUpdateClients={setClients} clients={clients} personalTasks={personalTasks} onNewTask={date=>setPersonalTaskSelection({date})} onOpenTask={task=>setPersonalTaskSelection(task)} onNew={date=>setAppointmentSelection({date})} onOpen={(id,a)=>setAppointmentSelection({clientId:id,appointment:a})} onCase={openCase} onFollowup={task=>{if(switchView('Case Detail',task.clientId,task.record.id))openFollowup(Number(task.taskKey.slice(9)),task.record,task.clientId)}}/>}
{['Client Import','Import History'].includes(screen)&&<ClientImport key={screen} initialTab={screen==='Import History'?'history':'import'} ref={utilityRef} clients={clients} onClose={()=>{utilityRef.current=null;goBack()}} onCommit={next=>{setClients(next)}}/>}
{screen==='Migration Review'&&<HistoryMigration fullPage clients={clients} onUpdate={setClients} onClose={goBack} onCase={openCase}/>}
{screen==='Staff Signatures'&&<ClientFiles key="shared-staff" staffOnly fullPage client={{id:'staff',docs:[],cases:[]}} onUpdate={()=>{}}/>}
{screen==='Data Storage'&&<Card title="Data Storage"><p>Records and preferences are saved in this browser. Uploaded demo files are stored separately in this browser's file storage.</p><p>This preview cannot select a desktop folder or open the original encrypted library. Clearing site data can remove records and files from this browser.</p><p>GitHub version snapshots save code, not client records or uploaded files. Desktop library backup and recovery are not connected.</p><Button onClick={goBack}>Back</Button></Card>}
{screen==='Documents and Forms'&&<Card title={client.name+' · Documents and Forms'}><Button onClick={()=>switchView('Documents')}>Open Documents & Signatures</Button><Button onClick={()=>switchView('Document History')}>Document Review & History</Button>{client.cases.map(r=><div className="item" key={r.id}><span>{r.form} · {r.applicationNumber||'Draft Case'}</span><Button onClick={()=>switchView('Form Editor',client.id,r.id)}>Open Form</Button><Button onClick={()=>switchView('Form History',client.id,r.id)}>Version History</Button><Button onClick={()=>switchView('Signed Copies',client.id,r.id)}>Signed Copies</Button></div>)}</Card>}
{screen==='Case Schedule'&&current&&<CaseTaskSchedule expanded onHistory={()=>switchView('Task History')} onChange={changeCase} clients={clients} clientId={client.id} record={current} onSchedule={(task,date)=>{const updated=rescheduleWorkday(clients,task,date);changeClient(task.clientId,c=>({...c,cases:c.cases.map(r=>r.id===task.record.id?updated:r)}))}}/>}
{screen==='Settings'&&<><ApplicationTools context={desktopContext} onAction={onMenuAction}/><Card title="Data Import" action={<Button onClick={()=>switchView('Client Import')}>Import Clients</Button>}/><AccountSettings/><HomepageSettings value={homeSettings} onChange={setHomeSettings} onGoHome={()=>switchView('Home')}/></>}
{screen==='Document History'&&<DocumentHistory ref={utilityRef} key={client.id} client={client} onUpdate={next=>changeClient(client.id,()=>next)} onBack={()=>switchView('Documents')}/>}
{screen==='Documents'&&<><Button onClick={()=>switchView('Document History')}>Review &amp; History</Button><button className="client-button" onClick={()=>switchView('Client Detail')}>Back to client profile</button><ClientFiles key={client.id} fullPage client={client} onUpdate={nextClient=>{const next=clients.map(c=>c.id===nextClient.id?nextClient:c);setClients(next)}}/></>}
{screen==='Record Details'&&<RecordDetails ref={utilityRef} key={client.id} client={client} clients={clients} onUpdate={next=>changeClient(client.id,()=>next)} onBack={()=>switchView('Client Detail')}/>}
{screen==='Client Detail'&&<ClientProfile key={client.id} client={client} editing={editing} profile={profile} onProfileChange={setProfile} onEdit={startProfile} onCancel={()=>setEditing(false)} onSave={saveProfile} onRecordDetails={()=>switchView('Record Details')} onViewDocuments={()=>switchView('Documents')} onNewCase={()=>show('New Enrollment')} onOpenCase={openCaseWindow} onExportJson={r=>exportWfc(client,r)} onUpdateClient={nextClient=>{const next=clients.map(c=>c.id===nextClient.id?nextClient:c);setClients(next)}} onAddVisit={()=>show('Visit Note')}
 onEditVisit={index=>{show('Visit Note');setFields({...client.visits[index],visitIndex:index})}}
 onDeleteVisit={index=>{if(window.confirm('Delete this visit note?'))changeClient(client.id,c=>({...c,visits:c.visits.filter((_,i)=>i!==index)}))}}
 onNewAppointment={()=>setAppointmentSelection({clientId:client.id})} onOpenAppointment={a=>setAppointmentSelection({clientId:client.id,appointment:a})}/>}

{['Case Detail','Form Editor'].includes(screen)&&current&&<>
{screen==='Case Detail'&&caseTab==='overview'&&<><CaseSummary ref={utilityRef} key={current.id} client={client} record={current} onChange={changeCase}/><FormSignatures standalone key={'signatures-'+current.id} client={client} record={current} onChange={changeCase} onManage={()=>openClient(client.id)}/><Card title="Case Documents"><CaseAttachments key={'documents-'+current.id} client={client} record={current} onChange={changeCase}/></Card></>}

{(screen==='Form Editor'||caseTab==='enroll')&&<>

{['201','501'].includes(current.form)?<Original201Editor ref={formEditorRef} key={current.id} record={current} client={client} onDirtyChange={setFormDirty} onSave={next=>{changeCase(()=>saveFormSnapshot(next,current));flash('Form saved')}}/>:<Original999Editor ref={formEditorRef} key={current.id} record={current} client={client} onDirtyChange={setFormDirty} onSave={next=>{changeCase(()=>saveFormSnapshot(next,current));flash('999 form saved')}}/>}

</>}
{screen==='Case Detail'&&caseTab==='activity'&&<><ActivityExit mode="activity" record={current} onChange={changeCase}/><WorkflowPanel key={current.id} record={current} clients={clients} clientId={client.id} onChange={changeCase}/><CaseTaskSchedule onHistory={()=>switchView('Task History')} onChange={changeCase} clients={clients} clientId={client.id} record={current} onSchedule={(task,date)=>{const updated=rescheduleWorkday(clients,task,date);changeClient(task.clientId,c=>({...c,cases:c.cases.map(r=>r.id===task.record.id?updated:r)}))}}/></>}
{screen==='Case Detail'&&caseTab==='notes'&&<><div className="action-line case-note-actions"><Button onClick={()=>switchView('Note Drafting')}>Draft from Activity</Button><Button onClick={()=>switchView('Note Management')}>Move Note to Another Case</Button></div><CaseNotes ref={notesRef} embedded workspace key={current.id} client={client} record={current} onChange={changeCase}/></>}
{screen==='Case Detail'&&caseTab==='exit'&&<ExitWorkspace ref={utilityRef} key={current.id} client={client} record={current} onChange={changeCase} openExitRequest={exitRequest?.caseId===current.id?exitRequest.token:null} onExitRequestHandled={()=>setExitRequest(null)}/>}
{screen==='Case Detail'&&caseTab==='followup'&&<><FollowupRecords expanded record={current} onOpen={index=>{if(confirmLeave())setCaseRound(index)}}/><FollowupPanel ref={followupRef} fullPage workspace key={current.id+':'+caseRound} client={client} record={current} index={caseRound} onChange={changeCase} onClose={()=>flash('Follow-up saved')}/></>}
</>}
{caseAttachmentsOpen&&current&&<div className="backdrop"><section className="dialog case-attachments-dialog" role="dialog" aria-modal="true" aria-label="Case Attachments"><div className="modal-head"><h2>Case Attachments</h2><Button onClick={()=>setCaseAttachmentsOpen(false)}>Close</Button></div><CaseAttachments key={current.id} client={client} record={current} onChange={changeCase}/></section></div>}
{detached&&!['Case Detail','Form Editor'].includes(screen)&&<Button onClick={()=>switchView('Case Detail')}>Back to Case</Button>}
{screen==='Task History'&&current&&<TaskHistory record={current} onChange={changeCase} onBack={()=>switchView('Case Detail')}/>}
{screen==='Note Drafting'&&current&&<NoteDrafting ref={utilityRef} key={current.id} record={current} onChange={changeCase} onBack={()=>switchView('Case Detail')}/>}
{screen==='Note Management'&&current&&<NoteManagement key={current.id} client={client} record={current} onUpdate={next=>changeClient(client.id,()=>next)} onBack={()=>switchView('Case Detail')}/>}
{screen==='Signed Copies'&&current&&<SignedCopies ref={utilityRef} key={current.id} record={current} onChange={changeCase} onBack={()=>switchView('Case Detail')}/>}
{screen==='Form History'&&current&&<FormHistory key={current.id} record={current} onChange={changeCase} onEditor={()=>switchView('Form Editor')}/>}
{screen==='Case Notes'&&current&&<CaseNotes ref={notesRef} key={current.id} client={client} record={current} onChange={changeCase} onBack={()=>switchView('Case Detail')}/>}
{screen==='Follow-up Detail'&&followSelection?.fullPage&&followRecord&&<FollowupPanel ref={followupRef} fullPage key={followSelection.clientId+followSelection.caseId+followSelection.index} client={followClient} record={followRecord} index={followSelection.index} onClose={()=>{setFollowSelection(null);goBack()}} onChange={fn=>changeClient(followSelection.clientId,c=>({...c,cases:c.cases.map(r=>r.id===followSelection.caseId?fn(r):r)}))}/>}
</main></div>
{menuSearch!==null&&<div className="backdrop"><section className="dialog" role="dialog" aria-modal="true" aria-label="Search applicants"><h2>Search Applicants</h2><form onSubmit={e=>{e.preventDefault();const value=menuSearch;setMenuSearch(null);openSearchResults(value)}}><label className="input">Name, client ID, phone or Application Number<input autoFocus value={menuSearch} onChange={e=>setMenuSearch(e.target.value)}/></label><div className="right"><Button onClick={()=>setMenuSearch(null)}>Cancel</Button><button className="btn primary" type="submit">Search</button></div></form></section></div>}
{modal&&<div className="backdrop" onClick={()=>setModal('')}><div className="dialog" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>{({ 'New Enrollment':'Start New Enrollment','Add Follow-up':'Record Follow-up','Client File':'Upload Client Document'})[modal]||modal}</h2><Button onClick={()=>setModal('')}>✕</Button></div>
{modal==='New Enrollment'&&<><p>Select the form type for a new independent Draft Case.</p><label className="choice"><input type="radio" checked={formChoice==='201'} onChange={()=>setFormChoice('201')}/> 201 — WIOA Adult</label><label className="choice"><input type="radio" checked={formChoice==='999'} onChange={()=>setFormChoice('999')}/> 999 — General Fund</label><label className="choice"><input type="radio" checked={formChoice==='501'} onChange={()=>setFormChoice('501')}/> 501 — WIOA Dislocated Worker</label><Input label="Program (required)" value={fields.program} onChange={v=>setFields(f=>({...f,program:v}))} placeholder="e.g. NJC / IHSS, HCA, Hospitality"/><label className="input">Prefill from an existing Case<select value={fields.prefillSource??prefillSources(client.cases)[0]?.id??''} onChange={e=>setFields(f=>({...f,prefillSource:e.target.value}))}><option value="">Do not copy previous answers</option>{prefillSources(client.cases).map(c=><option key={c.id} value={c.id}>{c.form} · {c.applicationDate||c.createdAt?.slice(0,10)||'Undated'} · {c.applicationNumber||c.id}</option>)}</select></label><p>Copied answers are suggestions for CA review. Dates, signatures, application numbers and attachments are not copied. Cross-form prefill currently includes mapped common answers.</p>{formChoice==='999'&&<label className="choice"><input type="checkbox" checked={!!fields.trainingRequired} onChange={e=>setFields(f=>({...f,trainingRequired:e.target.checked}))}/> Needs training supplement</label>}<div className="right"><Button onClick={()=>setModal('')}>Cancel</Button><Button kind="primary" disabled={!fields.program?.trim()} onClick={createEnrollment}>Create Draft</Button></div></>}
{modal==='Case Summary'&&<><Input label="Application Date" value={fields.applicationDate} onChange={v=>setFields(x=>({...x,applicationDate:v}))}/><Input label="Application Number" value={fields.applicationNumber} onChange={v=>setFields(x=>({...x,applicationNumber:v}))}/><Input label="Enrollment Date" value={fields.enrollmentDate} onChange={v=>setFields(x=>({...x,enrollmentDate:v}))}/><Button kind="primary" onClick={()=>{changeCase(c=>({...c,...fields}));setModal('')}}>Save Changes</Button></>}
{modal==='New Client'&&<><Input label="Name (required)" value={fields.name} onChange={v=>setFields(f=>({...f,name:v}))}/><Input type="tel" label="Phone (required)" value={fields.phone} onChange={v=>setFields(f=>({...f,phone:v}))}/><Input type="date" label="Service Date" value={fields.date} onChange={v=>setFields(f=>({...f,date:v}))}/><label className="input"><span>First Service Comment (optional)</span><textarea rows="3" value={fields.notes||''} onChange={e=>setFields(f=>({...f,notes:e.target.value}))}/></label><div className="right"><Button onClick={()=>setModal('')}>Cancel</Button><Button kind="primary" onClick={()=>{if(!fields.name?.trim()||!fields.phone?.trim()||!fields.date){flash('Name, phone and service date are required');return;}if(!confirmLeave())return;const c={id:'CL-'+uid(),name:fields.name.trim(),phone:fields.phone.trim(),email:'',employment:'Unknown',status:'Job Searching',needs:'',intakeDate:fields.date,docs:[],appointments:[],visits:fields.notes?.trim()?[{date:fields.date,notes:fields.notes.trim()}]:[],cases:[]};setClients(arr=>[...arr,c]);setEditing(false);setModal('');setRouteHistory(history=>pushNavigationHistory(history,{screen,clientId,caseId}));setClientId(c.id);setScreen('Client Detail')}}>Create Client</Button></div></>}

</div></div>}
{homeActivity&&(()=>{const selectedClient=clients.find(c=>c.id===homeActivity.clientId),selectedRecord=selectedClient?.cases.find(r=>r.id===homeActivity.caseId);return selectedRecord?<HomeActivity key={homeActivity.caseId+homeActivity.taskKey} client={selectedClient} record={selectedRecord} taskKey={homeActivity.taskKey} onClose={()=>setHomeActivity(null)} onChange={fn=>changeClient(selectedClient.id,c=>({...c,cases:c.cases.map(r=>r.id===selectedRecord.id?fn(r):r)}))}/>:null})()}
{followSelection&&!followSelection.fullPage&&followRecord&&<FollowupPanel ref={followupRef} key={followSelection.clientId+followSelection.caseId+followSelection.index} client={followClient} record={followRecord} index={followSelection.index} onClose={()=>setFollowSelection(null)} onChange={fn=>changeClient(followSelection.clientId,c=>({...c,cases:c.cases.map(r=>r.id===followSelection.caseId?fn(r):r)}))}/>}
{personalTaskSelection&&<EventEditor kind="Task" initial={personalTaskSelection} events={workdayEvents(clients,personalTasks)} onClose={()=>setPersonalTaskSelection(null)} onSave={draft=>{setPersonalTasks(items=>{const next={id:draft.id||uid(),title:draft.title,date:draft.date,time:draft.time,endTime:draft.endTime,endDate:draft.endDate,notes:draft.notes,completed:draft.completed};return items.some(t=>t.id===next.id)?items.map(t=>t.id===next.id?next:t):[...items,next]});setPersonalTaskSelection(null);flash('Task saved')}}/>}
{appointmentSelection&&<AppointmentPanel key={(appointmentSelection.appointment?.id||'new')+(appointmentSelection.clientId||'')} selection={appointmentSelection} clients={clients} events={workdayEvents(clients,personalTasks)} onCreateClient={(name,phone)=>{const c={id:'CL-'+uid(),name,phone,email:'',employment:'Unknown',status:'Job Searching',needs:'',docs:[],appointments:[],visits:[],cases:[]};setClients(arr=>[...arr,c]);return c}} onClose={()=>setAppointmentSelection(null)} onSave={(draft)=>{changeClient(draft.clientId,c=>{const appointments=[...(c.appointments||[])];const index=appointments.findIndex(a=>a.id===draft.id);const entry={...(index>=0?appointments[index]:{}),id:draft.id||uid(),date:draft.date,time:draft.time,endTime:draft.endTime,endDate:draft.endDate,title:draft.title,reason:draft.reason};if(index>=0)appointments[index]=entry;else appointments.push(entry);return {...c,appointments}});setAppointmentSelection(null);flash('Appointment saved')}} onDelete={(id,aid)=>{changeClient(id,c=>({...c,appointments:(c.appointments||[]).filter(a=>a.id!==aid)}));setAppointmentSelection(null);flash('Appointment deleted')}} onComplete={(id,aid,date,notes)=>{changeClient(id,c=>completeAppointment(c,aid,date,notes));setAppointmentSelection(null);flash('Appointment completed and service saved')}}/>}
{pendingLeave&&<div className="backdrop"><section className="dialog" role="dialog" aria-modal="true" aria-label="Unsaved form changes"><h2>Unsaved Form Changes</h2><p>Save your changes before leaving this form?</p><div className="action-line"><Button onClick={()=>setPendingLeave(null)}>Continue Editing</Button><Button onClick={()=>{formEditorRef.current?.discard();const run=pendingLeave.run;setPendingLeave(null);allowEditorLeave.current=true;run();allowEditorLeave.current=false}}>Discard Changes</Button><Button kind="primary" onClick={()=>{formEditorRef.current?.save();const run=pendingLeave.run;setPendingLeave(null);allowEditorLeave.current=true;run();allowEditorLeave.current=false}}>Save and Leave</Button></div></section></div>}
{message&&<div className="toast">{message}</div>}
</div>
}
export default App;
