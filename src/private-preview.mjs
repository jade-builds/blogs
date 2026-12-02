import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { shell } from './pages.mjs';

const mount='/private';
const files=new Map([
  ['interview.html','면접 준비 자료'],
  ['company.html','기업 조사 자료'],
]);
const menus=/(<nav (?:class="desktop-nav" aria-label="주 메뉴"|aria-label="모바일 메뉴")>[\s\S]*?)(<\/nav>)/g;

export function addPrivateNavigation(html,active=false,href='/private/') {
  const link='<a href="'+href+'"'+(active?' aria-current="page"':'')+'>Private</a>';
  return html.replace(menus,(_menu,links,closing)=>links+link+closing);
}

export function isPrivateRoute(pathname) {
  return pathname===mount||pathname.startsWith(mount+'/');
}

export async function privatePage(projectRoot,pathname) {
  if(pathname===mount||pathname===mount+'/') {
    const listing=[...files].map(([file,title])=>`<li><a href="/private/${file}">${title}</a></li>`).join('');
    const description='이 Mac의 로컬 미리보기에서만 읽는 면접 자료';
    return {body:addPrivateNavigation(shell({title:'Private',description,root:'/',noindex:true,body:`<main id="main" class="container article-page"><header class="article-header"><span class="eyebrow">LOCAL ONLY · PRIVATE</span><h1>Private</h1><p class="article-lead">${description}</p></header><section class="prose"><h2>면접 자료</h2><ul>${listing}</ul></section></main>`}),true),scripts:[]};
  }
  const name=pathname.slice(mount.length+1);
  if(!files.has(name))return null;
  let source;
  try {source=await readFile(path.join(projectRoot,'_private','interview',name),'utf8');}
  catch(error) {if(error.code==='ENOENT')return null;throw error;}
  const body=source.replace(/(<nav class="nav" aria-label="문서 목차">)/,'$1<a href="/private/">Private 목록 ↗</a>');
  const scripts=[...body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,code])=>"'sha256-"+createHash('sha256').update(code.replace(/\r\n?/g,'\n')).digest('base64')+"'");
  return {body,scripts};
}
