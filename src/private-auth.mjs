import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { constants } from 'node:fs';
import { open, mkdir, writeFile, rename, unlink } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const derive=promisify(scrypt);
export const privateConfig=path.join(homedir(),'.config','jade-notebook','private-auth.json');

function validPassword(password) {
  return typeof password==='string'&&[...password].length>=12&&Buffer.byteLength(password)<=256&&!/[\x00-\x1f\x7f]/.test(password);
}

async function passwordRecord(password) {
  if(!validPassword(password))throw new Error('비밀번호는 제어 문자 없이 12자 이상, UTF-8 256바이트 이하여야 합니다.');
  const salt=randomBytes(16), hash=await derive(password,salt,64);
  return {version:1,salt:salt.toString('hex'),hash:hash.toString('hex')};
}

function makeVerifier({salt,hash},id) {
  const saltBytes=Buffer.from(salt,'hex'), expected=Buffer.from(hash,'hex');
  const prefix=id+':';
  return async authorization=>{
    if(typeof authorization!=='string'||authorization.length>512)return false;
    const value=/^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization)?.[1];
    if(!value)return false;
    const credential=Buffer.from(value,'base64').toString('utf8');
    const password=credential.startsWith(prefix)?credential.slice(prefix.length):null;
    return validPassword(password)&&timingSafeEqual(await derive(password,saltBytes,64),expected);
  };
}

export async function passwordVerifier(password,id) {
  return makeVerifier(await passwordRecord(password),id);
}

export async function savePrivatePassword(file,password) {
  const record=await passwordRecord(password);
  const dir=path.dirname(file), tmp=path.join(dir,'.private-auth-'+randomBytes(12).toString('hex'));
  await mkdir(dir,{recursive:true,mode:0o700});
  await writeFile(tmp,JSON.stringify(record)+'\n',{mode:0o600,flag:'wx'});
  try {await rename(tmp,file);} finally {await unlink(tmp).catch(error=>{if(error.code!=='ENOENT')throw error;});}
}

export async function readPrivateVerifier(file,id) {
  let handle;
  try {handle=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
  try {
    const info=await handle.stat();
    if(!info.isFile()||(info.mode&0o077)!==0||info.size>4096)throw new Error('Unsafe private configuration');
    const {version,salt,hash}=JSON.parse(await handle.readFile('utf8'));
    if(version!==1||!(/^[a-f0-9]{32}$/.test(salt)&&/^[a-f0-9]{128}$/.test(hash)))throw new Error('Invalid private configuration');
    return makeVerifier({salt,hash},id);
  } finally {await handle.close();}
}
