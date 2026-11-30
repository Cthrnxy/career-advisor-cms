import {build} from 'esbuild';
import {unlink} from 'node:fs/promises';
import React from 'react';
import {create,act} from 'react-test-renderer';
import assert from 'node:assert/strict';
const path=`tests/.event-editor-${process.pid}.mjs`;
await build({entryPoints:['src/features/calendar/EventEditor.jsx'],bundle:true,platform:'node',format:'esm',outfile:path,loader:{'.css':'empty'},external:['react','react-dom']});
const {default:Editor}=await import(new URL(`./.event-editor-${process.pid}.mjs`,import.meta.url));await unlink(path);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.document={activeElement:null};
let app,saved,closed=0;const props={kind:'Task',initial:{date:'2026-11-30'},onSave:d=>saved=d,onClose:()=>closed++};
const text=n=>typeof n==='string'?n:(n.children||[]).map(text).join('');
const click=async label=>{const b=app.root.findAllByType('button').find(b=>text(b)===label);assert.ok(b,label);await act(()=>b.props.onClick())};
try{
 await act(()=>{app=create(React.createElement(Editor,props))});
 await act(()=>app.root.findByProps({'aria-label':'Close event editor'}).props.onClick());assert.equal(closed,1);
 await act(()=>app.root.findByProps({'aria-label':'Event title'}).props.onChange({target:{value:'Prepare handouts'}}));
 await act(()=>app.root.findByProps({'aria-label':'Close event editor'}).props.onClick());assert.equal(closed,1);
 assert.ok(app.root.findByProps({role:'alertdialog'}));await click('Cancel');assert.equal(app.root.findByProps({'aria-label':'Event title'}).props.value,'Prepare handouts');
 const start=app.root.findAllByType('input').find(n=>n.props.type==='time'&&!n.props.disabled);
 await act(()=>start.props.onChange({target:{value:'23:45'}}));
 assert.ok(app.root.findAllByType('input').some(n=>n.props.value==='00:15'));assert.ok(app.root.findAllByType('input').some(n=>n.props.value==='2026-12-01'));
 await act(()=>app.root.findByType('form').props.onSubmit({preventDefault(){}}));assert.equal(saved.title,'Prepare handouts');assert.equal(saved.clientId,'');
 await act(()=>app.root.findByProps({'aria-label':'Close event editor'}).props.onClick());await click('OK');assert.equal(closed,2);
 console.log('PASS: pristine close, discard Cancel retains values, midnight default, manual task save, discard OK');
}finally{if(app)await act(()=>app.unmount())}
