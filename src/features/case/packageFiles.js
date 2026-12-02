import {noteSnapshot} from '../notes/noteModel.js';
import {fileStore} from '../documents/fileStore.js';
// A standard uncompressed TAR keeps every Case-owned binary intact.
export function tarHeader(name,size){
 const bytes=new Uint8Array(512),encoder=new TextEncoder();
 const put=(offset,value,length)=>bytes.set(encoder.encode(value).slice(0,length),offset);
 put(0,name,100);put(100,'0000644\0',8);put(108,'0000000\0',8);put(116,'0000000\0',8);
 put(124,size.toString(8).padStart(11,'0')+'\0',12);put(136,'00000000000\0',12);
 bytes.fill(32,148,156);bytes[156]=48;put(257,'ustar\0',6);put(263,'00',2);
 const sum=bytes.reduce((a,b)=>a+b,0);put(148,sum.toString(8).padStart(6,'0')+'\0 ',8);return bytes;
}
export async function applicationFromArchive(archive,form){
 const data=new Uint8Array(await archive.arrayBuffer()),decoder=new TextDecoder();
 for(let offset=0;offset+512<=data.length;){
  const name=decoder.decode(data.subarray(offset,offset+100)).replace(/\0.*$/s,'');if(!name)break;
  const sizeText=decoder.decode(data.subarray(offset+124,offset+136)).replace(/\0.*$/s,'').trim();
  if(!/^[0-7]+$/.test(sizeText))throw Error('Saved enrollment package is invalid. Export the application again.');
  const size=parseInt(sizeText,8),start=offset+512;if(start+size>data.length)throw Error('Saved enrollment package is incomplete. Export the application again.');
  if(name===`application-${form}.pdf`)return new Blob([data.subarray(start,start+size)],{type:'application/pdf'});
  offset=start+Math.ceil(size/512)*512;
 }
 throw Error('The saved enrollment package has no application PDF. Export the application again.');
}
export async function buildCasePackage(record,read=fileStore,applicationPdf=null,{client,includeNotes=true}={}){
 const files=[...(record.attachments||[]),...Object.values(record.signatureFiles||{}).filter(Boolean)];
 const chunks=[],manifest=[],omissions=[];
 const append=(path,blob,metadata={})=>{chunks.push(tarHeader(path,blob.size),blob,new Uint8Array((512-blob.size%512)%512));manifest.push({path,...metadata})};
 if(!applicationPdf&&record.applicationPdf?.blobKey){applicationPdf=await read('get',record.applicationPdf.blobKey);if(!applicationPdf)throw Error('Saved application PDF is missing in this browser. Export the application again.');}
 if(!applicationPdf&&record.exportArtifactId){const packet=await read('get',record.exportArtifactId);if(!packet)throw Error('Saved enrollment package is missing in this browser. Export the application again.');applicationPdf=await applicationFromArchive(packet,record.form);}
 if(!applicationPdf&&record.exportedAt)throw Error('Saved application PDF is unavailable. Export the application again.');
 if(applicationPdf)append(`application-${record.form}.pdf`,applicationPdf,{title:'Last successfully exported application',exportedAt:record.exportedAt||null});else omissions.push('No application has been exported yet.');
 const notes=record.notePdfs?.find(v=>v.state==='finalized');
 if(includeNotes&&notes){
  if(notes.snapshot!==noteSnapshot(record)||(client&&notes.clientName!==client.name))throw Error('The saved Case Notes PDF is outdated. Review the notes and update their PDF before downloading the Case package.');
  const blob=await read('get',notes.id);if(!blob)throw Error('Saved Case Notes PDF is missing in this browser. Update the notes PDF first.');
  append('case-notes.pdf',blob,{title:'Latest finalized Case Notes',exportedAt:notes.at});
 }else omissions.push(includeNotes?'No finalized Case Notes PDF has been created yet.':'Formal Case Notes are available through Download Case Package.');
 if(includeNotes){
  const signed=record.signedCopies?.[0];
  if(signed?.reviewed&&signed.reviewedRevision===record.wfcSource?.revision){
   const blob=await read('get',signed.blobKey);if(!blob)throw Error('Reviewed signed application PDF is missing. Restore or upload it before downloading the package.');
   append(`signed-application-${record.form}.pdf`,blob,{title:'Latest reviewed signed application',formRevision:signed.reviewedRevision,reviewedAt:signed.reviewedAt});
  }else if(signed)omissions.push('Latest signed application needs review against the current saved form.');
 }
 for(const [i,file] of files.entries()){
  if(!file.blobKey)throw new Error('An attachment has no file content. Replace it before packaging.');
  const blob=await read('get',file.blobKey);if(!blob)throw new Error('An attachment is missing in this browser.');
  const name=`files/${i+1}-${(file.name||'document').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-75)}`;
  append(name,blob,{title:file.title||file.kind,evidence:file.evidence||{}});
 }
 const json=new Blob([JSON.stringify({caseId:record.id,form:record.form,applicationNumber:record.applicationNumber,evidenceAssignments:record.evidenceAssignments||{},files:manifest,omissions},null,2)]);
 chunks.push(tarHeader('manifest.json',json.size),json,new Uint8Array((512-json.size%512)%512),new Uint8Array(1024));
 return new Blob(chunks,{type:'application/x-tar'});
}
