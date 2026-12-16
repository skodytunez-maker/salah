import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
const app=readFileSync('dist/js/app.js','utf8');
const css=readFileSync('dist/style.css','utf8');
assert.match(css,/body,body \*\{[^}]*-webkit-touch-callout:none;[^}]*-webkit-user-select:none;[^}]*user-select:none;/);
assert.match(css,/body :is\(input,textarea,select,[^}]+-webkit-touch-callout:default;[^}]*user-select:text;/);
const win=new Window({url:'https://example.test/'}),document=win.document;
try{
 document.body.innerHTML='<main><section class="rank-showcase"><div class="rank-listeners"><button class="rank-listener" data-listener-index="0"><span>U</span><img></button></div></section><a href="#radio">Радио</a><article data-message="1"><p>Текст</p></article><input><textarea></textarea><div contenteditable="true"><em>Редактирование</em></div><select></select></main>';
 const stylesheet=document.createElement('style');
 stylesheet.textContent=css.slice(css.indexOf('/* Stop iOS text handles'));
 document.head.append(stylesheet);
 const rule=(selector,key)=>win.getComputedStyle(document.querySelector(selector)).getPropertyValue(key);
 for(const target of ['.rank-listener span','.rank-listener img','a','p']){
  assert.equal(rule(target,'user-select'),'none',target);
  // happy-dom discards WebKit extensions. Their source is checked above.
 }
 assert.equal(rule('textarea','user-select'),'text');
 assert.equal(rule('input','user-select'),'text');
 const start=app.indexOf('function protectInterface('),end=app.indexOf("document.addEventListener('contextmenu',protectInterface,true);",start);
 assert.ok(start>0&&end>start);
 runInNewContext(app.slice(start,app.indexOf(';',end)+1),{document,window:win});
 const fire=(selector,type,pointerType='touch')=>document.querySelector(selector).dispatchEvent(new win.PointerEvent(type,{bubbles:true,cancelable:true,pointerType}));
 for(const target of ['span','img','a','p']){
  assert.equal(fire(target,'selectstart'),false,target);
  assert.equal(fire(target,'contextmenu'),false,target);
  for(const name of ['click','pointerdown','pointermove','pointerup','touchstart','touchmove','copy'])assert.ok(fire(target,name),target+' '+name);
 }
 for(const target of ['textarea','input','em','select']){
  for(const name of ['contextmenu','selectstart','copy','paste'])assert.ok(fire(target,name),target+' '+name);
 }
 assert.equal(fire('a','contextmenu','mouse'),true);
 console.log('PASS touch callout and native selection guard across initials, text, photo and links, normal editing, tap, scroll and copy');
}finally{await win.happyDOM.abort();}

