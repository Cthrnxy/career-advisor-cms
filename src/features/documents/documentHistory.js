const clone=v=>structuredClone(v);
export function fileVersion(file){const {versions,history,index,...value}=file;return clone(value);}
export function replaceDocument(old,entry,at=new Date().toISOString()){
 return {...entry,reviewed:false,reviewedAt:null,versions:old?[...(old.versions||[]),fileVersion(old)]:[],history:[...(old?.history||[]),{at,action:old?'File replaced; review cleared':'File uploaded',blobKey:entry.blobKey}]};
}
export function reviewDocument(file,reviewed,at=new Date().toISOString()){
 if(!file.blobKey)throw Error('Upload file content before reviewing this document.');
 return {...file,reviewed,reviewedAt:reviewed?at:null,history:[...(file.history||[]),{at,action:reviewed?'Reviewed current file':'Review removed',blobKey:file.blobKey}]};
}
export function restoreDocument(file,index,reason,at=new Date().toISOString()){
 const version=file.versions?.[index];if(!version?.blobKey)throw Error('This file version is unavailable.');if(!reason?.trim())throw Error('Enter a restore reason.');
 const next=replaceDocument(file,{...clone(version),id:file.id,uploadedAt:at},at);
 next.history.push({at,action:'Earlier file restored for review',reason:reason.trim(),blobKey:version.blobKey});return next;
}
export function editDocumentMetadata(file,values,at=new Date().toISOString()){
 const changed=JSON.stringify(file.evidence||{})!==JSON.stringify(values.evidence||{});
 return {...file,...values,...(changed?{reviewed:false,reviewedAt:null}:{}),history:[...(file.history||[]),{at,action:changed?'Title / evidence updated; review cleared':'Title updated'}]};
}
