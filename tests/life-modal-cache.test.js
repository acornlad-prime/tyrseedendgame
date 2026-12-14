import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
// Execute the actual command wrapper, rather than matching one historical form
// of its prefix condition. Render the real empty-modal branch after dispatch.
const command=source.slice(source.indexOf('function command('),source.indexOf('function actionButton('));
const render=source.slice(source.indexOf('function renderModal() {'),source.indexOf('async function toggleSound'));
assert.ok(command.startsWith('function command('));assert.ok(render.startsWith('function renderModal() {'));
for(const action of ['life-story-defer','story-defer'])test(`${action} invalidates the modal cache and clears the real empty-modal branch`,()=>{
 let cleared=0,dispatched=0,saved=0;
 const personal=action.startsWith('life-');
 const state={event:personal?null:{id:'story_returned_bottle'},ending:null,lifeStory:{pending:personal?{id:'life-story-contact-introduction'}:null}};
 const context={action,modalKey:personal?'life-story-life-story-contact-introduction':'event-story_returned_bottle',choosingOrigin:false,recovery:null,settings:false,help:false,waitingNotice:'',waitingFor:null,state,modalRoot:{innerHTML:'previous pending question'},modalFocus:{sync(value){assert.equal(value,null);cleared++;}},
  act(actualState,actualAction){assert.equal(actualState,state);assert.equal(actualAction,action);dispatched++;actualState.event=null;actualState.lifeStory.pending=null;return {ok:true};},
  saveGame(){saved++;},toast(){assert.fail('A successful silent defer needs no toast');},assertInvalidated(value){assert.equal(value,null,`${action} must invalidate the cached key before rendering`);}};
 vm.runInNewContext(`${command}\n${render}\nfunction render(){assertInvalidated(modalKey);renderModal();}\ncommand(action);`,context);
 assert.equal(dispatched,1);assert.equal(saved,1);assert.equal(context.modalRoot.innerHTML,'');assert.equal(context.modalKey,'');assert.equal(cleared,1);
 vm.runInNewContext('renderModal();',context);assert.equal(cleared,1,'An unchanged genuinely empty modal is cached after clearing');
});
