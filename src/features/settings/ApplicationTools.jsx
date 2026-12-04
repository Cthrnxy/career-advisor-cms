import React from 'react';
import {desktopMenus} from '../desktopMenu/menuModel.js';
import './applicationTools.css';
export default function ApplicationTools({context,onAction}){
 return <section className="card application-tools" aria-label="Application tools"><div className="card-head"><h2>Application Tools</h2></div><div className="application-tools-groups">{desktopMenus(context).map(group=><details key={group.id}><summary>{group.label}</summary><div>{group.items.map((item,index)=>item.separator?<hr key={index}/>:<button type="button" key={item.id} disabled={!!item.disabled} onClick={()=>onAction(item.id)}><span>{item.label}</span>{(item.reason||item.description)&&<small>{item.reason||item.description}</small>}</button>)}</div></details>)}</div></section>;
}
