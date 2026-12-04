import {build} from 'esbuild';import {unlink} from 'node:fs/promises';import React from 'react';import {create,act} from 'react-test-renderer';import assert from 'node:assert/strict';
const path=`tests/.desktop-menu-${process.pid}.mjs`;
await build({stdin:{contents:"export {default as Menu} from './src/features/desktopMenu/DesktopMenu.jsx';export {default as App} from './src/App.jsx';",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'esm',outfile:path,loader:{'.css':'empty'},external:['react','react-dom'],plugins:[{name:'pdf-test-boundary',setup(b){b.onResolve({filter:/^pdfjs-dist/},a=>({path:a.path,namespace:'testpdf'}));b.onLoad({filter:/.*/,namespace:'testpdf'},a=>({contents:a.path.includes('worker')?'export default "worker"':'export const GlobalWorkerOptions={};export function getDocument(){throw Error("PDF canvas is outside this menu test")}'}));}}]});
const {Menu,App}=await import(new URL(`./.desktop-menu-${process.pid}.mjs`,import.meta.url));await unlink(path);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.document=new EventTarget();globalThis.window=new EventTarget();window.confirm=()=>false;window.location=new URL('https://demo.example/');
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{store.set(k,v)},removeItem:k=>{store.delete(k)}};
const text=n=>typeof n==='string'?n:(n?.children||[]).map(text).join('');let app,calls=[];
const button=name=>app.root.findAllByType('button').find(n=>text(n)===name);
const trigger=name=>app.root.findAllByProps({role:'menuitem'}).find(n=>n.props['aria-haspopup']==='menu'&&text(n)===name);
const entry=prefix=>app.root.findAllByProps({role:'menuitem'}).find(n=>!n.props['aria-haspopup']&&text(n).startsWith(prefix));
await act(()=>{app=create(React.createElement(Menu,{context:{},onAction:id=>calls.push(id)}))});
await act(()=>trigger('File').props.onClick());assert.equal(trigger('File').props['aria-expanded'],true);assert.equal(entry('Save applicant').props['aria-disabled'],true);
await act(()=>entry('Save applicant').props.onClick());assert.equal(calls.length,0);
await act(()=>entry('New applicant').props.onClick());assert.deepEqual(calls,['new-client']);assert.equal(app.root.findAllByProps({role:'menu'}).length,0);
await act(()=>trigger('Batch').props.onClick());await act(()=>trigger('Navigate').props.onPointerEnter());assert.equal(app.root.findByProps({role:'menu'}).props['aria-label'],'Navigate');
await act(()=>app.root.findByProps({role:'menu'}).props.onKeyDown({key:'Escape',preventDefault(){}}));assert.equal(app.root.findAllByProps({role:'menu'}).length,0);
await act(()=>trigger('File').props.onClick());await act(()=>document.dispatchEvent(new Event('pointerdown')));assert.equal(app.root.findAllByProps({role:'menu'}).length,0);await act(()=>app.unmount());
// Application tools live in Settings; main screens have no application menu.
await act(()=>{app=create(React.createElement(App))});assert.equal(app.root.findAllByProps({role:'menubar'}).length,0);
const settings=()=>app.root.findAllByType('button').find(n=>n.props.title==='Settings');
const tool=prefix=>app.root.findByProps({'aria-label':'Application tools'}).findAllByType('button').find(n=>text(n).startsWith(prefix));
await act(()=>settings().props.onClick());assert.equal(tool('Back up library').props.disabled,true);
await act(()=>tool('Search applicants').props.onClick());let dialog=app.root.findByProps({'aria-label':'Search applicants'});
await act(()=>dialog.findByType('input').props.onChange({target:{value:'NoSuchDemoClient'}}));await act(()=>dialog.findByType('form').props.onSubmit({preventDefault(){}}));assert.equal(app.root.findAllByProps({'aria-label':'Search applicants'}).length,0);
await act(()=>settings().props.onClick());await act(()=>tool('Library import activity').props.onClick());assert.match(text(app.root),/No import batches recorded/);
await act(()=>settings().props.onClick());await act(()=>tool('Shared staff signatures').props.onClick());assert.match(text(app.root),/CA Signature · Shared/);
let locked=0;window.addEventListener('cms-lock',()=>locked++);await act(()=>settings().props.onClick());await act(()=>tool('Lock app').props.onClick());assert.equal(locked,1);
await act(()=>app.unmount());console.log('PASS: application tools moved to Settings, navigation, disabled actions and lock preserved');

// Profile opens an independent, reusable Case window without navigating the parent.
let opened=0,focused=0;const popup={closed:false,opener:{},location:{href:'about:blank',replace(url){this.href=url}},focus(){focused++}};window.open=()=>{opened++;return popup};
await act(()=>{app=create(React.createElement(App))});
const home=app.root.find(n=>typeof n.type==='function'&&n.props.onOpenClient&&n.props.onOpenCase);
await act(()=>home.props.onOpenClient('CL-1024'));
const profile=app.root.find(n=>typeof n.type==='function'&&n.props.onOpenCase&&n.props.onEdit&&n.props.client);
const selected=profile.props.client.cases[0];await act(()=>profile.props.onOpenCase(selected));assert.equal(opened,1);assert.equal(popup.opener,null);assert.match(popup.location.href,/caseWindow=1/);assert.ok(app.root.find(n=>typeof n.type==='function'&&n.props.onOpenCase&&n.props.onEdit&&n.props.client));
await act(()=>profile.props.onOpenCase(selected));assert.equal(opened,1);assert.equal(focused,2);
// New enrollment creates a persisted draft and opens it without replacing Profile.
await act(()=>profile.props.onNewCase());
const programInput=app.root.findAllByType('input').find(n=>n.props.placeholder==='e.g. NJC / IHSS, HCA, Hospitality');
await act(()=>programInput.props.onChange({target:{value:'NJC'}}));
await act(()=>button('Create Draft').props.onClick());assert.equal(opened,2);
const remainingProfile=app.root.find(n=>typeof n.type==='function'&&n.props.onOpenCase&&n.props.onEdit&&n.props.client);
assert.equal(remainingProfile.props.client.cases[0].program,'NJC');assert.ok(popup.location.href.includes(remainingProfile.props.client.cases[0].id));
await act(()=>app.unmount());
window.location=new URL(popup.location.href);await act(()=>{app=create(React.createElement(App))});assert.equal(app.root.findAllByProps({role:'menubar'}).length,0);assert.equal(app.root.findAllByProps({'aria-label':'Case sections'}).length,1);assert.match(text(app.root.findByType('h1')),/Application/);assert.equal(app.root.findAll(n=>n.type==='aside'&&String(n.props.className).startsWith('sidebar')).length,0);
await act(()=>button('Enroll').props.onClick());assert.ok(app.root.findByType('main').props.className.includes('case-form-main'));await act(()=>app.unmount());
console.log('PASS: Profile stays open, repeat click focuses Case, detached route works after parent unmount, form fills viewport');
