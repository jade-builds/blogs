import { openPrivate } from './private-crypto.js';

const form=document.querySelector('#private-unlock');
const status=document.querySelector('#private-status');
const password=document.querySelector('#private-password');
const reader=document.querySelector('#private-reader');
const frame=reader.querySelector('iframe');
const buttons=[...reader.querySelectorAll('[data-document]')];
const labels=new Map(buttons.map(button=>[button.dataset.document,button.textContent]));
const submit=form.querySelector('button');
let documents;
let session=0;

function showDocument(name,fragment='') {
  const doc=new DOMParser().parseFromString(documents[name],'text/html');
  const policy=doc.createElement('meta');
  policy.httpEquiv='Content-Security-Policy';
  policy.content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
  doc.head.prepend(policy);
  const navigation=doc.createElement('script');
  navigation.textContent=`
    document.addEventListener('click',event=>{
      const target=event.target.closest('a[href]')?.getAttribute('href');
      const match=/^(interview|company)\\.html(?:#([a-z0-9-]+))?$/.exec(target);
      if(!match)return;
      event.preventDefault();
      parent.postMessage({type:'private-document',name:match[1],fragment:match[2]||''},'*');
    });
    window.addEventListener('load',()=>document.getElementById(${JSON.stringify(fragment)})?.scrollIntoView());
  `;
  doc.body.append(navigation);
  for(const link of doc.querySelectorAll('a[href^="https://"]')){
    link.target='_blank';
    link.rel='noopener noreferrer';
  }
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.document===name));
  frame.title=labels.get(name);
  frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
}

for(const button of buttons)button.addEventListener('click',()=>showDocument(button.dataset.document));
window.addEventListener('message',event=>{
  const data=event.data;
  if(!documents||event.source!==frame.contentWindow||event.origin!=='null'||data?.type!=='private-document'||!labels.has(data.name)||typeof data.fragment!=='string'||!/^[a-z0-9-]{0,80}$/.test(data.fragment))return;
  showDocument(data.name,data.fragment);
});
function lock() {
  session++;
  documents=undefined;
  frame.srcdoc='';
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
    buttons[0].focus();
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
