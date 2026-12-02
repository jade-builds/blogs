const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});
const encode=bytes=>btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));

async function derive(password,salt,usage) {
  const secret=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600_000},secret,{name:'AES-GCM',length:256},false,[usage]);
}

export async function sealPrivate(documents,password) {
  if(typeof password!=='string'||[...password].length<10||encoder.encode(password).length>256)throw new Error('공개 암호화 비밀번호는 10자 이상, UTF-8 256바이트 이하여야 합니다.');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await derive(password,salt,'encrypt');
  const result=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(documents)));
  return {version:1,salt:encode(salt),iv:encode(iv),ciphertext:encode(new Uint8Array(result))};
}

export function parsePrivate(bundle) {
  const {version,salt,iv,ciphertext}=bundle;
  if(version!==1||Object.keys(bundle).length!==4||!([salt,iv,ciphertext].every(value=>typeof value==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(value)))||ciphertext.length>2_000_000)throw new Error('Invalid encrypted bundle');
  const decoded={salt:decode(salt),iv:decode(iv),ciphertext:decode(ciphertext)};
  if(decoded.salt.length!==16||decoded.iv.length!==12||decoded.ciphertext.length<=16)throw new Error('Invalid encrypted bundle');
  return decoded;
}

export async function openPrivate(bundle,password) {
  const {salt,iv,ciphertext}=parsePrivate(bundle);
  const key=await derive(password,salt,'decrypt');
  return JSON.parse(decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,ciphertext)));
}
