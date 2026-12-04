import usePdfWidth from './usePdfWidth.js';
import React,{useEffect,useRef,useState} from 'react';
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {fillSupportPdf} from './supportPdf.js';
GlobalWorkerOptions.workerSrc=workerUrl;
export default function SupportPdfPreview({kind,schema,values,title}){
 const canvas=useRef(null),[zoom,setZoom]=useState(1),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const availableWidth=usePdfWidth(canvas);
 const snapshot=JSON.stringify(values);
 useEffect(()=>{let cancelled=false,task,render;setLoading(true);setError('');
 const timer=setTimeout(async()=>{try{const blob=await fillSupportPdf(kind,schema,JSON.parse(snapshot));if(cancelled)return;task=getDocument({data:new Uint8Array(await blob.arrayBuffer())});const doc=await task.promise;if(cancelled)return;const page=await doc.getPage(1),viewport=page.getViewport({scale:zoom*availableWidth/page.getViewport({scale:1}).width});if(cancelled||!canvas.current)return;canvas.current.width=viewport.width;canvas.current.height=viewport.height;render=page.render({canvasContext:canvas.current.getContext('2d'),viewport});await render.promise;if(!cancelled)setLoading(false)}catch(e){if(!cancelled){setError(e.message);setLoading(false)}}},300);
 return()=>{cancelled=true;clearTimeout(timer);render?.cancel();task?.destroy()};},[kind,schema,snapshot,zoom,availableWidth]);
 return <aside className="support-pdf original-preview" aria-label={title}><div className="support-preview-tools"><strong>{title}</strong><label>Zoom <select aria-label="PDF zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[.75,1,1.25,1.5].map(z=><option key={z} value={z}>{z*100}%</option>)}</select></label></div>{loading&&<p role="status">Updating preview…</p>}{error&&<p role="alert">PDF preview: {error}</p>}<canvas ref={canvas} hidden={!!error} aria-label={title+' page 1'}/></aside>;
}
