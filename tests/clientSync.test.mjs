import test from 'node:test';import assert from 'node:assert/strict';
import {mergeClientChanges,caseWindowUrl,readWorkspaceRoute} from '../src/features/workspace/clientSync.js';
const base=[{id:'c1',name:'Test',address:'Old',cases:[{id:'r1',evFields:{p1w1:'Test'},applicationNumber:''},{id:'r2',form:'999'}]},{id:'c2',name:'Other',cases:[]}];
test('Case save preserves a profile edit and changes to other cases/windows',()=>{
 const proposed=structuredClone(base);proposed[0].cases[0].evFields.p1w2='Employer';
 const latest=structuredClone(base);latest[0].address='New address';latest[0].cases[1].applicationNumber='GOV-2';latest[1].name='Other updated';
 const merged=mergeClientChanges(base,proposed,latest);assert.equal(merged[0].address,'New address');assert.equal(merged[0].cases[0].evFields.p1w2,'Employer');assert.equal(merged[0].cases[1].applicationNumber,'GOV-2');assert.equal(merged[1].name,'Other updated');assert.equal(base[0].address,'Old');
});
test('Profile save does not overwrite a Case export saved from another window',()=>{
 const proposed=structuredClone(base);proposed[0].name='Updated';const latest=structuredClone(base);latest[0].cases[0].exportedAt='2026-12-03';latest.push({id:'c3',name:'New',cases:[]});
 const merged=mergeClientChanges(base,proposed,latest);assert.equal(merged[0].name,'Updated');assert.equal(merged[0].cases[0].exportedAt,'2026-12-03');assert.equal(merged.length,3);
});
test('Deleted cases are not resurrected by a stale window',()=>{const proposed=structuredClone(base);proposed[0].cases[0].applicationNumber='OLD';const latest=structuredClone(base);latest[0].cases.shift();assert.equal(mergeClientChanges(base,proposed,latest)[0].cases.some(r=>r.id==='r1'),false)});
test('Detached URLs encode stable IDs, drop previous query/hash and validate route mode',()=>{const url=caseWindowUrl({href:'https://demo.example/?other=1#old'},'client &1','case/201');const parsed=new URL(url);assert.equal(parsed.origin,'https://demo.example');assert.equal(parsed.hash,'');assert.equal(parsed.searchParams.has('other'),false);assert.deepEqual(readWorkspaceRoute(parsed.search),{detached:true,clientId:'client &1',caseId:'case/201'});assert.equal(readWorkspaceRoute('?client=c1').detached,false)});
