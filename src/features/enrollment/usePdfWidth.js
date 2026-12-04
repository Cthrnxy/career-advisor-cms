import {useEffect,useState} from 'react';
export default function usePdfWidth(canvas){
 const [width,setWidth]=useState(600);
 useEffect(()=>{const node=canvas.current?.parentElement;if(!node)return;const measure=()=>setWidth(Math.max(240,node.clientWidth-32));measure();if(typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect()},[canvas]);
 return width;
}
