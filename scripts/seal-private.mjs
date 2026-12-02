import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { root } from './build.mjs';
import { openPrivate, sealPrivate } from '../src/private-crypto.mjs';

const dir=path.join(root,'encrypted');
const file=path.join(dir,'interview.json');
const password=process.env.PRIVATE_PW;
const validDocuments=documents=>['interview','company'].every(key=>typeof documents?.[key]==='string'&&/<html[ >]/i.test(documents[key]));
try {
  if(!password)throw new Error('PRIVATE_PW 환경변수가 필요합니다.');
  if(process.argv[2]==='--verify') {
    const opened=await openPrivate(JSON.parse(await readFile(file,'utf8')),password);
    if(!validDocuments(opened))throw new Error('암호화 묶음에 두 HTML 문서가 필요합니다.');
    console.log('암호화 자료와 PRIVATE_PW 일치 확인');
  } else {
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
  if(process.argv[2]==='--verify')console.error('암호화 묶음 확인 실패: PRIVATE_PW와 파일을 확인하세요.');
  else console.error(error.message);
  process.exitCode=1;
}
