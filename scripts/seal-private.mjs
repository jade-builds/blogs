import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { userInfo } from 'node:os';
import path from 'node:path';
import { root } from './build.mjs';
import { openPrivate, sealPrivate } from '../src/private-crypto.mjs';

const dir=path.join(root,'encrypted');
const file=path.join(dir,'interview.json');
const verify=process.argv[2]==='--verify';
const validDocuments=documents=>['interview','company'].every(key=>typeof documents?.[key]==='string'&&/<html[ >]/i.test(documents[key]));
function keychainPassword() {
  if(process.platform!=='darwin')return undefined;
  try {
    return execFileSync('/usr/bin/security',['find-generic-password','-a',userInfo().username,'-s','jade-notebook.github-pages.private-pw','-w'],{
      encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30_000,maxBuffer:8192,
    }).replace(/\n$/,'');
  } catch {throw new Error('Mac 키체인에서 비밀번호를 읽지 못했습니다. README의 최초 1회 설정을 확인하세요.');}
}
try {
  const useKeychain=!verify&&process.env.PRIVATE_PW===undefined&&process.platform==='darwin';
  const password=useKeychain?keychainPassword():process.env.PRIVATE_PW;
  if(!password)throw new Error('PRIVATE_PW 환경변수가 필요합니다.');
  if(verify) {
    const opened=await openPrivate(JSON.parse(await readFile(file,'utf8')),password);
    if(!validDocuments(opened))throw new Error('암호화 묶음에 두 HTML 문서가 필요합니다.');
    console.log('암호화 자료와 PRIVATE_PW 일치 확인');
  } else {
    if(useKeychain){
      const previous=await readFile(file,'utf8').catch(error=>{if(error.code==='ENOENT')return null;throw error;});
      if(previous)try{await openPrivate(JSON.parse(previous),password);}
      catch{throw new Error('키체인 비밀번호가 기존 암호화 파일과 맞지 않습니다. 파일을 바꾸지 않았습니다.');}
    }
    const docs=Object.fromEntries(await Promise.all(['interview','company'].map(async key=>[key,await readFile(path.join(root,'_private','interview',key+'.html'),'utf8')])));
    if(!validDocuments(docs))throw new Error('두 원본 HTML을 찾을 수 없습니다.');
    const bundle=await sealPrivate(docs,password);
    await mkdir(dir,{recursive:true});
    const temp=path.join(dir,'.interview-'+randomUUID());
    await writeFile(temp,JSON.stringify(bundle)+'\n',{flag:'wx',mode:0o600});
    try {await rename(temp,file);} finally {await unlink(temp).catch(err=>{if(err.code!=='ENOENT')throw err;});}
    console.log('암호화 완료: encrypted/interview.json (원본과 비밀번호는 포함되지 않음)');
  }
} catch(error) {
  if(verify)console.error('암호화 묶음 확인 실패: PRIVATE_PW와 파일을 확인하세요.');
  else console.error(error.message);
  process.exitCode=1;
}
