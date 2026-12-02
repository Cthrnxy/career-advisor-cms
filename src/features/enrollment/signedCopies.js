import {PDFDocument} from 'pdf-lib';
import {fileStore} from '../documents/fileStore.js';
import {validateFile} from '../documents/documentModel.js';
export async function addSignedCopy(record,file,{read=fileStore,at=new Date().toISOString(),restoredFrom=null}={}){
 if(record.hold)throw Error('This Case is on hold.');
 validateFile(file);
 if(file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name||''))throw Error('Choose a PDF file.');
 if(!record.wfcSource?.revision)throw Error('Save the application form before adding a signed copy.');
 const pdf=await PDFDocument.load(await file.arrayBuffer());
 const expected=record.form==='999'?8:12;
 if(pdf.getPageCount()!==expected)throw Error(`The signed copy must contain all ${expected} pages of this application.`);
 const id=crypto.randomUUID();await read('put',id,file);
 const entry={id,blobKey:id,name:`signed-${record.form}-${id}.pdf`,title:`Signed ${record.form} application`,at,uploadedAt:at,formRevision:record.wfcSource.revision,reviewed:false,restoredFrom};
 return {...record,signedCopies:[entry,...(record.signedCopies||[])],signedCopyHistory:[...(record.signedCopyHistory||[]),{at,action:restoredFrom?'Earlier signed copy restored for review':'Signed copy uploaded',id,restoredFrom}]};
}
export function reviewSignedCopy(record,id,at=new Date().toISOString()){
 const entry=record.signedCopies?.find(v=>v.id===id);if(!entry)throw Error('Signed copy no longer exists.');
 return {...record,signedCopies:record.signedCopies.map(v=>v.id===id?{...v,reviewed:true,reviewedRevision:record.wfcSource.revision,reviewedAt:at}:v),signedCopyHistory:[...(record.signedCopyHistory||[]),{at,action:'Signed copy reviewed against saved form',id,revision:record.wfcSource.revision}]};
}
