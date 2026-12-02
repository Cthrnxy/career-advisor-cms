/**
 * One current workspace, not browser-style multi-tab navigation.
 * Breadcrumbs describe the information hierarchy rather than pretending the
 * user must have visited every parent.  "Back" follows actual workspace history.
 */
export function getRouteId(screen,clientId,caseId){
 if(['Documents','Document History','Record Details','Documents and Forms'].includes(screen))return screen+':'+clientId;
 if(screen==='Client Detail')return 'client:'+clientId;
 if(screen==='Case Detail')return 'case:'+clientId+':'+caseId;
 if(['Task History','Note Management','Note Drafting','Signed Copies','Case Schedule'].includes(screen))return screen+':'+clientId+':'+caseId;
 if(screen==='Form History')return 'form-history:'+clientId+':'+caseId;
 if(screen==='Case Notes')return 'notes:'+clientId+':'+caseId;
 if(screen==='Follow-up Detail')return 'followup:'+clientId+':'+caseId;
 if(screen==='Form Editor')return 'form:'+clientId+':'+caseId;
 return screen;
}
export function getRouteLabel(route,client,record){
 if(!route)return 'Home';
 switch(route.screen){
  case 'Home': return 'Home';
  case 'Client Detail':return client?.name||'Client Profile';
  case 'Case Detail':return (record?.form||'Enrollment')+' Case';
  case 'Follow-up Detail':return 'Follow-up';
  case 'Form Editor':return (record?.form||'Enrollment')+' Form';
  case 'Enroll Clients':return 'Ready for Enroll';
  case 'Follow-ups':return 'Follow-up Cases';
  case 'Enrolled Cases':return 'Enrolled Cases';
  default:return route.screen||'Home';
 }
}
export function getBreadcrumbs(screen,client,record){
 const home={label:'Home',screen:'Home'};
 const name=client?.name||'Client Profile';
 const clientsItem={label:'Clients',screen:'Clients'};
 const clientItem={label:name,screen:'Client Detail',clientId:client?.id};
 const caseItem={label:(record?.form||'Enrollment')+' Case',screen:'Case Detail',clientId:client?.id,caseId:record?.id};
 if(screen==='Home')return [];
 if(['Import History','Migration Review','Staff Signatures','Data Storage'].includes(screen))return [home,{label:screen,screen}];
 if(screen==='Documents and Forms')return [home,clientsItem,clientItem,{label:screen,screen,clientId:client?.id}];
 if(screen==='Client Import')return [home,clientsItem,{label:'Client Import',screen}];
 if(screen==='Record Details')return [home,clientsItem,clientItem,{label:screen,screen,clientId:client?.id}];
 if(screen==='Document History')return [home,clientsItem,clientItem,{label:'Documents',screen:'Documents',clientId:client?.id},{label:'Review & History',screen,clientId:client?.id}];
 if(screen==='Documents')return [home,clientsItem,clientItem,{label:'Documents',screen,clientId:client?.id}];
 if(screen==='Client Detail')return [home,clientsItem,clientItem];
 if(screen==='Case Detail')return [home,clientsItem,clientItem,caseItem];
 if(['Task History','Note Management','Note Drafting','Signed Copies','Case Schedule'].includes(screen))return [home,clientsItem,clientItem,caseItem,{label:screen,screen,clientId:client?.id,caseId:record?.id}];
 if(screen==='Form History')return [home,clientsItem,clientItem,caseItem,{label:'Form History',screen,clientId:client?.id,caseId:record?.id}];
 if(screen==='Case Notes')return [home,clientsItem,clientItem,caseItem,{label:'Case Notes',screen,clientId:client?.id,caseId:record?.id}];
 if(screen==='Follow-up Detail')return [home,clientsItem,clientItem,caseItem,{label:'Follow-up',screen,clientId:client?.id,caseId:record?.id}];
 if(screen==='Form Editor')return [home,clientsItem,clientItem,caseItem,{label:'Enrollment Form',screen:'Form Editor',clientId:client?.id,caseId:record?.id}];
 const labels={
  'Enroll Clients':'Ready for Enroll',
  'Enrolled Cases':'Enrolled Cases',
  'Follow-ups':'Follow-up Cases',
  'Exited Cases':'Exited Cases',
  'Clients':'Clients',
  'Calendar':'Calendar',
  'Settings':'Settings'
 };
 return [home,{label:labels[screen]||screen,screen}];
}
export function pushNavigationHistory(history,route){
 return [...(history||[]),{screen:route.screen,clientId:route.clientId,caseId:route.caseId}].slice(-40);
}
