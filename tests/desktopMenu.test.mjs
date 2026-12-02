import test from 'node:test';import assert from 'node:assert/strict';
import {desktopMenus,menuContext} from '../src/features/desktopMenu/menuModel.js';
const item=(ctx,id)=>desktopMenus(ctx).flatMap(m=>m.items).find(i=>i.id===id);
test('desktop menus preserve original categories and distinguish unavailable native features',()=>{
 assert.deepEqual(desktopMenus().map(m=>m.label),['File','Batch','Appearance','Navigate','Encrypted library']);
 for(const id of ['backup','restore','batch-generate','password','prepare-wfc','dark-mode']){assert.equal(item({},id).disabled,true);assert.ok(item({},id).reason)}
 for(const id of ['new-client','import','search','migration','import-history','staff-signatures','lock'])assert.ok(!item({},id).disabled);
});
test('contextual menu actions never use a hidden previously selected client or Case on Home',()=>{
 const home=menuContext('Home',{hasClient:true,hasCase:true,editing:true});for(const id of ['save-profile','save-form','export-notes','overview','notes','schedule','history','documents'])assert.ok(!item(home,id)||item(home,id).disabled);
 assert.equal(item(menuContext('Client Detail',{hasClient:true,editing:true}),'save-profile').disabled,false);
 assert.equal(item(menuContext('Client Detail',{hasClient:true,hasCase:false}),'notes').disabled,true);
 assert.equal(item(menuContext('Form Editor',{hasClient:true,hasCase:true}),'save-form').disabled,false);
 assert.equal(item(menuContext('Case Detail',{hasClient:true,hasCase:true}),'export-notes').disabled,false);
});
test('open dialogs disable navigation and mutations but allow locking the demo',()=>{
 for(const id of ['new-client','import','search','save-profile','save-form','export-notes','notes'])assert.equal(item({blocked:true,canSaveProfile:true,canSaveForm:true,canExportNotes:true,caseContext:true},id).disabled,true);
 assert.ok(!item({blocked:true},'lock').disabled);
});
