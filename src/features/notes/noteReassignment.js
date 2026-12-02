export function reassignNote(client,sourceId,noteId,targetId,reason,expectedRevision,at=new Date().toISOString()){
 const source=client.cases?.find(r=>r.id===sourceId),target=client.cases?.find(r=>r.id===targetId),note=source?.caseNotes?.find(n=>n.id===noteId);
 if(!source||!target||!note||sourceId===targetId)throw Error('Choose a note and a different Case for this client.');
 if(source.hold||target.hold)throw Error('A selected Case is on hold.');
 if(!reason?.trim())throw Error('Record a reason for moving this note.');
 if((note.revision||1)!==expectedRevision)throw Error('The note changed. Select it again before moving.');
 if(target.caseNotes?.some(n=>n.id===noteId))throw Error('The target Case already has this note.');
 const event={at,action:'Note reassigned',sourceId,targetId,noteId,reason:reason.trim()};
 const moved={...structuredClone(note),enrollmentId:targetId,reviewed:false,reviewedAt:null,revision:(note.revision||1)+1,updatedAt:at,history:[...(note.history||[]),{...event,after:note.text}]};
 return {...client,cases:client.cases.map(r=>r.id===sourceId?{...r,caseNotes:r.caseNotes.filter(n=>n.id!==noteId),noteTransfers:[...(r.noteTransfers||[]),event]}:r.id===targetId?{...r,caseNotes:[...(r.caseNotes||[]),moved],noteTransfers:[...(r.noteTransfers||[]),event]}:r)};
}
