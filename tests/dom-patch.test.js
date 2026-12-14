import test from 'node:test';
import assert from 'node:assert/strict';
import {patchDOM} from '../src/dom-patch.js';
class Element {
 constructor(name,attrs={},children=[]){this.nodeType=1;this.nodeName=name;this.attrs={...attrs};this.childNodes=[];children.forEach(n=>this.appendChild(n));}
 get attributes(){return Object.entries(this.attrs).map(([name,value])=>({name,value}));}
 getAttribute(name){return this.attrs[name]??null;}hasAttribute(name){return Object.hasOwn(this.attrs,name);}setAttribute(name,value){this.attrs[name]=value;}removeAttribute(name){delete this.attrs[name];}
 insertBefore(node,before){if(node.parent)node.remove();node.parent=this;const at=before?this.childNodes.indexOf(before):-1;if(at<0)this.childNodes.push(node);else this.childNodes.splice(at,0,node);}
 appendChild(node){node.parent=this;this.childNodes.push(node);}get lastChild(){return this.childNodes.at(-1);}remove(){this.parent.childNodes.splice(this.parent.childNodes.indexOf(this),1);}
 replaceWith(node){const at=this.parent.childNodes.indexOf(this);this.parent.childNodes[at]=node;node.parent=this.parent;}
}
test('a different keyed disclosure does not inherit a previously opened group',()=>{
 for(const [a,b] of [[{'data-key':'future-patterns'},{'data-key':'known-patterns'}],[{id:'fleet-construction'},{id:'fleet-transfers'}],[{'data-key':'old'},{}],[{}, {'data-key':'new'}]]){
 const old=new Element('DETAILS',{...a,open:''}),next=new Element('DETAILS',b),root=new Element('DIV',{},[old]);patchDOM(root,new Element('DIV',{},[next]));assert.equal(root.childNodes[0],next);assert.equal(next.hasAttribute('open'),false);
 }
});
test('same-identity disclosure respects the user opening or closing it across rendering',()=>{
 for(const open of [true,false]){const attrs={'data-key':'dependency-chain'},old=new Element('DETAILS',{...attrs,...open?{open:''}:{}}),root=new Element('DIV',{},[old]);patchDOM(root,new Element('DIV',{},[new Element('DETAILS',{...attrs,open:''})]));assert.equal(root.childNodes[0],old);assert.equal(old.hasAttribute('open'),open);}
});
test('patching retains modal protection on the stable app root',()=>{
 const root=new Element('DIV',{id:'app',inert:'','aria-hidden':'true'});patchDOM(root,new Element('DIV',{id:'app'}),root);assert(root.hasAttribute('inert'));assert.equal(root.getAttribute('aria-hidden'),'true');
});
test('native-equal subtrees retain live controls without walking unchanged descendants',()=>{
 const input=new Element('INPUT',{value:'suggested'});input.value='player edit';
 const old=new Element('SECTION',{'data-key':'same'},[input]),next=new Element('SECTION',{'data-key':'same'},[new Element('INPUT',{value:'suggested'})]);
 let checked=0;old.isEqualNode=node=>{checked++;assert.equal(node,next);return true;};
 Object.defineProperty(old,'attributes',{get(){throw Error('Equal subtree must not enter attribute walk');}});
 patchDOM(old,next);assert.equal(checked,1);assert.equal(old.childNodes[0],input);assert.equal(input.value,'player edit');
});
test('structurally changed subtrees still update exact attributes and preserve node ownership',()=>{
 const old=new Element('SECTION',{'data-key':'same'},[new Element('INPUT',{value:'1'})]),next=new Element('SECTION',{'data-key':'same'},[new Element('INPUT',{value:'2'})]);
 old.isEqualNode=()=>false;const original=old.childNodes[0];patchDOM(old,next);assert.equal(old.childNodes[0],original);assert.equal(original.getAttribute('value'),'2');
});

test('inserting and reordering keyed siblings preserves live form nodes and edits',()=>{
 const field=new Element('INPUT',{'data-invasion-field':'amountKg',value:'250000'});field.value='20000000';
 const form=new Element('DIV',{'data-invasion-form-id':'boundary'},[field]),status=new Element('P',{'data-key':'status'}),root=new Element('DIV',{},[form,status]);
 const next=new Element('DIV',{},[new Element('P',{'data-key':'status'}),new Element('DIV',{'data-invasion-form-id':'boundary'},[new Element('INPUT',{'data-invasion-field':'amountKg',value:'250000'})])]);
 patchDOM(root,next);assert.equal(root.childNodes[1],form);assert.equal(form.childNodes[0],field);assert.equal(field.value,'20000000');
});
test('an open native selector keeps its options until focus leaves',()=>{
 const option=new Element('OPTION',{value:'a',selected:''}),select=new Element('SELECT',{'data-invasion-theater':''},[option]);select.value='a';select.ownerDocument={activeElement:select};
 const next=()=>new Element('SELECT',{'data-invasion-theater':''},[new Element('OPTION',{value:'b',selected:''})]);
 assert.equal(patchDOM(select,next()),false);assert.equal(select.childNodes[0],option);assert.equal(select.value,'a');
 select.ownerDocument.activeElement=null;assert.equal(patchDOM(select,next()),true);assert.equal(select.childNodes[0].getAttribute('value'),'b');
});

test('same display key with a new element ID or payer is a different control identity',()=>{
 for(const [before,after] of [[{'data-key':'same',id:'first'},{'data-key':'same',id:'second'}],[{'data-invasion-form-id':'ship','data-invasion-base':'{"fromId":"a"}'},{'data-invasion-form-id':'ship','data-invasion-base':'{"fromId":"b"}'}]]){
  const old=new Element('DIV',before),next=new Element('DIV',after),root=new Element('SECTION',{},[old]);patchDOM(root,new Element('SECTION',{},[next]));assert.equal(root.childNodes[0],next);
 }
});
