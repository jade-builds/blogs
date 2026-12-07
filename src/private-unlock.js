import { openPrivate } from './private-crypto.js';

const form=document.querySelector('#private-unlock');
const status=document.querySelector('#private-status');
const password=document.querySelector('#private-password');
const reader=document.querySelector('#private-reader');
const mount=reader.querySelector('#private-document');
const view=mount.attachShadow({mode:'open'});
const buttons=[...reader.querySelectorAll('[data-document]')];
const labels=new Map(buttons.map(button=>[button.dataset.document,button.textContent]));
const submit=form.querySelector('button');
let documents;
let session=0;
const checks=new Map();
const elements=new Set('a blockquote br button caption code details div h1 h2 h3 header input label li main nav ol p section small span strong summary table tbody td th thead tr ul'.split(' '));
const attributes=new Set('aria-label aria-live class data-core data-task for hidden id placeholder role scope'.split(' '));
let activeFilter;
let printState;

function localLink(value) {
  return /^#[a-z0-9-]+$/.test(value)||/^(interview|company)\.html(?:#[a-z0-9-]+)?$/.test(value);
}

function copySafe(node,target) {
  if(node.nodeType===Node.TEXT_NODE){target.append(document.createTextNode(node.data));return;}
  const tag=node.localName;
  if(!elements.has(tag)||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
  if(tag==='input'&&!['search','checkbox'].includes(node.getAttribute('type')))return;
  const output=document.createElement(tag);
  for(const {name,value} of node.attributes){
    if(attributes.has(name)||(tag==='details'&&name==='open'))output.setAttribute(name,value);
    if(tag==='a'&&name==='href'){
      if(localLink(value))output.setAttribute('href',value);
      else if(/^https:\/\//i.test(value)){
        const url=new URL(value);
        if(url.protocol==='https:'&&!url.username&&!url.password){
          output.href=url.href;output.target='_blank';output.rel='noopener noreferrer';
        }
      }
    }
  }
  if(tag==='button')output.type='button';
  if(tag==='input')output.type=node.getAttribute('type');
  for(const child of node.childNodes)copySafe(child,output);
  target.append(output);
}

function initStudyView() {
  const query=view.getElementById('query'),core=view.getElementById('core'),out=view.getElementById('result');
  if(!query||!core||!out)return;
  const areas=[...view.querySelectorAll('.bank-section')],qas=[...view.querySelectorAll('.qa')];
  const norm=value=>value.normalize('NFC').toLocaleLowerCase('ko').replace(/\s+/g,' ').trim();
  const entries=qas.map(q=>[q,norm(q.textContent+' '+q.closest('section').querySelector('h2').textContent)]);
  const refresh=()=>{
    const terms=norm(query.value).split(' ').filter(Boolean);
    let shown=0;
    for(const [q,hay] of entries){q.hidden=(core.checked&&!q.hasAttribute('data-core'))||!terms.every(term=>hay.includes(term));if(!q.hidden)shown++;}
    for(const area of areas)area.hidden=![...area.querySelectorAll('.qa')].some(q=>!q.hidden);
    out.textContent=shown?qas.length+'개 중 '+shown+'개 표시 · 지원 자료의 프로젝트만 표시':'일치하는 질문이 없습니다. 검색어나 우선 필터를 바꿔 보세요.';
  };
  activeFilter={query,core,refresh};
  query.addEventListener('input',refresh);
  core.addEventListener('change',refresh);
  view.getElementById('controls').hidden=false;
  view.getElementById('expand').addEventListener('click',()=>qas.forEach(q=>{if(!q.hidden)q.open=true;}));
  view.getElementById('collapse').addEventListener('click',()=>view.querySelectorAll('.qa,.reveal,.concept-detail').forEach(detail=>{detail.open=false;}));
  for(const checkbox of view.querySelectorAll('[data-task]')){
    const key=checkbox.dataset.task;
    checkbox.checked=checks.get(key)===true;
    checkbox.addEventListener('change',()=>checks.set(key,checkbox.checked));
  }
  refresh();
}

function jump(id) {
  const target=view.getElementById(id);
  if(!target)return;
  if(target.hidden&&activeFilter){activeFilter.query.value='';activeFilter.core.checked=false;activeFilter.refresh();}
  target.scrollIntoView({block:'start'});
}

function showDocument(name,fragment='') {
  const inert=document.createElement('template');
  inert.innerHTML=documents[name];
  const css=[...inert.content.querySelectorAll('style')].map(style=>style.textContent).join('\n');
  if(/url\s*\(|@import|\\/i.test(css))throw new Error('Unsupported document styles');
  const style=document.createElement('style');
  style.textContent=css.replaceAll(':root',':host').replace(/\bhtml\s*\{/g,':host{').replace(/\bbody\s*\{/g,'.document-body{')+
    '\n:host{display:block;text-align:start;letter-spacing:normal;word-break:normal}.document-body [id]{scroll-margin-top:var(--private-offset,120px)}.document-body .nav{top:var(--private-offset,120px);max-height:none;overflow:visible}';
  const content=document.createElement('div');
  content.className='document-body';
  for(const child of inert.content.childNodes)copySafe(child,content);
  activeFilter=undefined;
  view.replaceChildren(style,content);
  initStudyView();
  mount.style.setProperty('--private-offset',((document.querySelector('.site-header')?.offsetHeight??0)+12)+'px');
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.document===name));
  if(fragment)jump(fragment);else reader.scrollIntoView({block:'start'});
}

for(const button of buttons)button.addEventListener('click',()=>showDocument(button.dataset.document));
view.addEventListener('click',event=>{
  const target=event.target.closest('a[href]')?.getAttribute('href');
  if(!target||!localLink(target))return;
  event.preventDefault();
  if(target.startsWith('#'))jump(target.slice(1));
  else {
    const [name,fragment]=target.split('#');
    showDocument(name.slice(0,-5),fragment);
  }
});
window.addEventListener('beforeprint',()=>{
  printState=[...view.querySelectorAll('.bank-section,details')].map(el=>[el,el.hidden,el.open]);
  for(const [el] of printState){el.hidden=false;if(el.matches('details'))el.open=true;}
});
window.addEventListener('afterprint',()=>{
  for(const [el,hidden,open] of printState??[]){el.hidden=hidden;if(el.matches('details'))el.open=open;}
  printState=undefined;
});

function lock() {
  session++;
  documents=undefined;
  view.replaceChildren();
  activeFilter=undefined;
  checks.clear();
  status.textContent='';
  reader.hidden=true;
  form.hidden=false;
  form.reset();
}
reader.querySelector('[data-lock]').addEventListener('click',()=>{lock();password.focus();});
window.addEventListener('pagehide',lock);

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;
  const pending=++session;
  status.textContent='암호화된 자료를 여는 중입니다.';
  let passphrase=password.value;
  password.value='';
  try {
    const response=await fetch(new URL('interview.json',import.meta.url),{cache:'no-store',credentials:'omit'});
    if(!response.ok)throw new Error('Encrypted bundle unavailable');
    const opened=await openPrivate(await response.json(),passphrase);
    if(pending!==session)return;
    if([...labels.keys()].some(key=>typeof opened?.[key]!=='string'))throw new Error('Invalid document set');
    documents=opened;
    form.hidden=true;
    reader.hidden=false;
    showDocument('interview');
    buttons[0].focus({preventScroll:true});
    status.textContent='자료를 열었습니다.';
  } catch {
    if(pending!==session)return;
    lock();
    status.textContent='자료를 열 수 없습니다. 비밀번호를 확인하거나 잠시 뒤 다시 시도하세요.';
    password.focus();
  } finally {
    passphrase='';
    submit.disabled=false;
  }
});
