import React,{useEffect,useState} from 'react';
import {dateKey,monthDays} from './calendarModel.js';
import {addDays,asDate,workdayEvents,eventsForDay,filterWorkday,isOverdue} from './workdayModel.js';
import './calendar.css';
import {eventTitle} from './eventEditorModel.js';
import EventPreview from './EventPreview.jsx';
const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const types=['All','Appointment','Task','Enrollment / Exit','Follow-up'];
const color=e=>e.type==='Appointment'?'appointment':e.type==='Task'?'activity':e.type==='Follow-up'?'followup':'enrollment';
const longDate=day=>asDate(day).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'});
export default function CalendarPage({clients,personalTasks=[],onNew,onNewTask,onOpenTask,onOpen,onCase,onFollowup}){
 const [today,setToday]=useState(dateKey),[selected,setSelected]=useState(dateKey);
 const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const [view,setView]=useState('Month'),[scope,setScope]=useState('date'),[status,setStatus]=useState('pending'),[type,setType]=useState('All');
 const [panel,setPanel]=useState(false),[preview,setPreview]=useState(null),[notice,setNotice]=useState('');
 const [processing,setProcessing]=useState(null);
 const events=workdayEvents(clients,personalTasks),work=events.filter(e=>e.type!=='Appointment');
 useEffect(()=>{const timer=setInterval(()=>setToday(dateKey()),30000);return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(processing){const current=workdayEvents(clients,personalTasks).find(e=>e.key===processing);if(!current||current.completed){setPreview(null);setPanel(true);setNotice('Completed. The day’s list has been updated.');setProcessing(null)}}},[clients,personalTasks,processing]);
 const filtered=filterWorkday(events,{status,type,scope,today}),dayEvents=eventsForDay(filterWorkday(events,{status,type}),selected);
 const choose=day=>{setSelected(day);setMonth(new Date(asDate(day).getFullYear(),asDate(day).getMonth(),1));setPreview(null);setPanel(true)};
 const open=(e,event)=>{setPreview({item:e,anchor:event?.currentTarget})};
 const openDay=day=>{choose(day);setScope('date')};
 const move=n=>{if(view==='Week')choose(addDays(selected,n*7));else{const d=new Date(month.getFullYear(),month.getMonth()+n,1);choose(dateKey(d))}};
 const miniDays=monthDays(month),weekStart=addDays(selected,-asDate(selected).getDay());
 const days=view==='Week'?Array.from({length:7},(_,i)=>asDate(addDays(weekStart,i))):miniDays;
 const due=eventsForDay(work.filter(t=>!t.completed),today).length,overdue=work.filter(t=>isOverdue(t,today)).length;
 const monthTitle=month.toLocaleDateString('en-US',{month:'long',year:'numeric'});
 const openDetails=e=>{setPreview(null);if(e.manual){setProcessing(e.key);onOpenTask(e)}else if(e.type==='Appointment'){setProcessing(e.key);onOpen(e.clientId,e)}else if(e.type==='Follow-up')onFollowup(e);else onCase(e.record,e.clientId)};
 const eventButton=(e,detail=false)=><button type="button" className={`calendar-event wd-${color(e)} ${detail?'wd-event-detail':'wd-event-strip'} ${e.completed?'is-complete':''}`} key={e.key} onClick={event=>open(e,event)} title={`${e.time?e.time+' · ':''}${e.label} – ${e.name}`}>
 {detail?<><span>{e.type}{e.completed?' · Completed':''}{e.time?' · '+e.time:''}</span>{e.type==='Appointment'?<><strong>{e.name}</strong><span>{e.label}</span></>:<strong>{e.label}</strong>}<small>{e.dueDate?'Due: '+e.dueDate+' · ':''}{e.date?'Planned: '+e.date:'Not scheduled'}</small></>:<><span className="wd-strip-time">{e.time||''}</span><span className="wd-strip-title">{eventTitle(e)}</span></>}
 </button>;
 return <div className="workday"><header className="workday-heading"><div><h1>My Workday</h1><p className="wd-summary">{due} due or planned today · {overdue} overdue · {work.filter(t=>!t.completed).length} open tasks</p></div><div className="wd-create-buttons"><button className="btn primary" onClick={()=>onNew(selected)}>+ New Appointment</button><button className="btn secondary" onClick={()=>onNewTask(selected)}>+ New Task</button></div></header>
 {notice&&<div className="wd-notice" role="status">{notice}<button aria-label="Dismiss notice" onClick={()=>setNotice('')}>×</button></div>}
 <div className={'workday-layout '+(panel?'wd-with-details':'')}><aside className="workday-sidebar">
 <div className="mini-heading"><button aria-label="Previous mini calendar month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}>‹</button><strong>{monthTitle}</strong><button aria-label="Next mini calendar month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}>›</button></div>
 <div className="mini-calendar">{weekdays.map(d=><small key={d}>{d[0]}</small>)}{miniDays.map(d=><button key={dateKey(d)} className={(dateKey(d)===selected?'selected ':'')+(d.getMonth()!==month.getMonth()?'outside':'')} aria-label={dateKey(d)} onClick={()=>openDay(dateKey(d))}>{d.getDate()}</button>)}</div>
 <h3>Filters</h3><label className="calendar-filter">Show<select value={scope} onChange={e=>{setScope(e.target.value);setPreview(null);if(e.target.value!=='date')setView('Agenda')}}><option value="date">Selected date</option><option value="overdue">Overdue</option><option value="unscheduled">Unscheduled</option></select></label>
 <label className="calendar-filter">Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="pending">Not completed</option><option value="completed">Completed</option><option value="all">All</option></select></label>
 <label className="calendar-filter">Type<select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
 <div className="wd-legend">{types.slice(1).map(t=><span className={'wd-'+color({type:t})} key={t}>{t}</span>)}</div>
 </aside><section className="calendar-main"><div className="calendar-toolbar"><h2>{view==='Week'?`${longDate(weekStart)} – ${longDate(addDays(weekStart,6))}`:monthTitle}</h2><div className="wd-toolbar-buttons"><button className="btn secondary" aria-label="Previous period" onClick={()=>move(-1)}>‹</button><button className="btn secondary" aria-label="Next period" onClick={()=>move(1)}>›</button><button className="btn secondary" onClick={()=>openDay(today)}>Today</button><label className="wd-view">View<select aria-label="Calendar view" value={view} onChange={e=>{setView(e.target.value);if(e.target.value!=='Agenda')setScope('date')}}>{['Month','Week','Agenda'].map(v=><option key={v}>{v}</option>)}</select></label></div></div>
 {view==='Agenda'?<div className="wd-agenda"><h3>{scope==='overdue'?'Overdue items':scope==='unscheduled'?'Unscheduled items':longDate(selected)}</h3>{(scope==='date'?eventsForDay(filtered,selected):filtered).map(e=>eventButton(e,true))}{!(scope==='date'?eventsForDay(filtered,selected):filtered).length&&<p className="calendar-note">No items match this view.</p>}</div>:
 <div className="calendar-scroll"><div className={'month-grid '+(view==='Week'?'wd-week':'')}>{weekdays.map(d=><div className="weekday" key={d}>{d}</div>)}{days.map(d=>{const key=dateKey(d),items=eventsForDay(filtered,key),shown=view==='Month'?items.slice(0,3):items;return <div className={'month-cell '+(d.getMonth()!==month.getMonth()?'outside ':'')+(key===selected?'selected-day':'')} key={key} onClick={e=>{if(e.target===e.currentTarget)openDay(key)}} onDoubleClick={e=>{if(e.target.closest('.calendar-event,.wd-more'))return;openDay(key);onNew(key)}}><button className={'day-number '+(key===today?'today':'')} aria-label={`Select ${key}`} onClick={()=>openDay(key)}>{d.getDate()}</button>{shown.map(e=>eventButton(e))}{view==='Month'&&items.length>3&&<button className="wd-more" onClick={()=>openDay(key)}>+{items.length-3} more</button>}</div>})}</div></div>}
 <p className="calendar-note">Select a date to see its items. Double-click a date to add an appointment.</p></section>
 {panel&&<aside className="wd-details" aria-label="Selected day details"><header><h2>{longDate(selected)}</h2><button className="btn secondary" aria-label="Close details" onClick={()=>{setPanel(false);setPreview(null)}}>×</button></header>
 <><h3>Tasks ({dayEvents.filter(e=>e.type!=='Appointment').length})</h3>{dayEvents.filter(e=>e.type!=='Appointment').map(e=>eventButton(e,true))}{!dayEvents.some(e=>e.type!=='Appointment')&&<p className="calendar-note">No tasks for this date.</p>}<h3>Appointments ({dayEvents.filter(e=>e.type==='Appointment').length})</h3>{dayEvents.filter(e=>e.type==='Appointment').map(e=>eventButton(e,true))}{!dayEvents.some(e=>e.type==='Appointment')&&<p className="calendar-note">No appointments for this date.</p>}</>
 </aside>}
 </div>{preview&&<EventPreview item={events.find(e=>e.key===preview.item.key)||preview.item} anchor={preview.anchor} onClose={()=>setPreview(null)} onOpen={openDetails}/>}</div>;
}
