import {useEffect,useRef,useState} from 'react';
import {mergeClientChanges} from './clientSync.js';
export default function useSharedClients(key,load){
 const [clients,setState]=useState(load),current=useRef(clients);
 const read=()=>{try{const value=JSON.parse(localStorage.getItem(key));return Array.isArray(value)?value:current.current}catch{return current.current}};
 useEffect(()=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(current.current));const refresh=()=>{const next=read();if(JSON.stringify(next)!==JSON.stringify(current.current)){current.current=next;setState(next)}};const changed=e=>{if(e.key===key||e.key===null)refresh()};window.addEventListener('storage',changed);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('storage',changed);window.removeEventListener('focus',refresh)}},[key]);
 const update=updater=>{const base=current.current;const proposed=typeof updater==='function'?updater(base):updater;const next=mergeClientChanges(base,proposed,read());localStorage.setItem(key,JSON.stringify(next));current.current=next;setState(next)};
 return [clients,update];
}
