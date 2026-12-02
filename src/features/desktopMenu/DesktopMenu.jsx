import React,{useEffect,useRef,useState} from 'react';
import {desktopMenus} from './menuModel.js';
import './desktopMenu.css';
export default function DesktopMenu({context,onAction}){
 const [open,setOpen]=useState(null),root=useRef(null),triggers=useRef([]),popup=useRef(null),focusEdge=useRef(null);
 const menus=desktopMenus(context),current=menus.find(m=>m.id===open);
 const close=(focus=false)=>{const i=menus.findIndex(m=>m.id===open);setOpen(null);if(focus)triggers.current[i]?.focus()};
 useEffect(()=>{if(!open)return;const outside=e=>{if(!root.current?.contains(e.target))setOpen(null)};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)},[open]);
 useEffect(()=>{if(open&&focusEdge.current){const items=popup.current?.querySelectorAll('[role="menuitem"]');(focusEdge.current==='last'?items?.[items.length-1]:items?.[0])?.focus();focusEdge.current=null}},[open]);
 const show=(index,edge)=>{focusEdge.current=edge;setOpen(menus[index].id);if(open===menus[index].id){const items=popup.current?.querySelectorAll('[role="menuitem"]');(edge==='last'?items?.[items.length-1]:items?.[0])?.focus();focusEdge.current=null}};
 const menuKeys=e=>{const items=[...(popup.current?.querySelectorAll('[role="menuitem"]')||[])],index=items.indexOf(document.activeElement);
  if(e.key==='Escape'){e.preventDefault();close(true)}
  else if(e.key==='Tab')close();
  else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[next]?.focus()}
  else if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();const i=menus.findIndex(m=>m.id===open);show((i+(e.key==='ArrowRight'?1:-1)+menus.length)%menus.length,'first')}
 };
 return <header className="desktop-menu" ref={root}><nav role="menubar" aria-label="Application menu">{menus.map((menu,index)=><div className="desktop-menu-group" key={menu.id}><button type="button" role="menuitem" className="desktop-menu-trigger" ref={el=>triggers.current[index]=el} aria-haspopup="menu" aria-expanded={open===menu.id} aria-controls={'desktop-menu-'+menu.id} onClick={()=>setOpen(open===menu.id?null:menu.id)} onPointerEnter={()=>{if(open)setOpen(menu.id)}} onKeyDown={e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();show(index,e.key==='ArrowUp'?'last':'first')}else if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();const i=e.key==='Home'?0:e.key==='End'?menus.length-1:(index+(e.key==='ArrowRight'?1:-1)+menus.length)%menus.length;triggers.current[i]?.focus();if(open)setOpen(menus[i].id)}else if(e.key==='Escape')close(true)}}>{menu.label}</button>{open===menu.id&&<div role="menu" aria-label={menu.label} id={'desktop-menu-'+menu.id} className="desktop-menu-popup" ref={popup} onKeyDown={menuKeys}>{current.items.map((item,i)=>item.separator?<div className="desktop-menu-separator" role="separator" key={i}/>:<button type="button" tabIndex={-1} role="menuitem" aria-disabled={!!item.disabled} key={item.id} onClick={()=>{if(!item.disabled){close(true);onAction(item.id)}}}><span>{item.label}</span>{(item.reason||item.description)&&<small>{item.reason||item.description}</small>}</button>)}</div>}</div>)}</nav><span className="desktop-menu-version">UI V1.2 · Demo</span></header>;
}
