import React from 'react';
import {homepageTasks,filterHomeTasks} from './homeTasks.js';
export default function MyTasks({clients,onCalendar,onOpenCase,onOpenFollowup,onActivity,onExit}){
 const tasks=filterHomeTasks(homepageTasks(clients));
 const open=t=>{if(t.type==='Activity')onActivity(t);else if(t.type==='Follow-up')onOpenFollowup(t.record,t.clientId,Number(t.taskKey.slice(9)));else if(t.type==='Exit'&&t.record.exitDraft)onExit(t);else onOpenCase(t.record,t.clientId)};
 return <section className="home-panel home-daily-panel">
  <div className="home-panelhead"><h3>☑ &nbsp; To-do ({tasks.length})</h3><button onClick={onCalendar}>View All &nbsp; ›</button></div>
  {tasks.slice(0,5).map(t=><button className="home-todo-row" key={t.clientId+':'+t.id+':'+t.taskKey} onClick={()=>open(t)} title={t.label+' — '+t.name}>
   <span className="home-todo-box" aria-hidden="true"/><span className="home-todo-label">{t.label} – {t.name}</span><span aria-hidden="true">›</span>
  </button>)}
  {!tasks.length&&<p className="home-empty">No tasks today.</p>}
 </section>;
}
