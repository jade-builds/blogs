import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { privateConfig, savePrivatePassword } from '../src/private-auth.mjs';

if(!process.stdin.isTTY||!process.stderr.isTTY) {
  console.error('터미널에서 직접 npm run private:password 를 실행하세요. 비밀번호를 명령 인수·파이프로 전달하지 마세요.');
  process.exitCode=1;
} else {
  const hidden=new Writable({write(_chunk,_encoding,done){done();}});
  const rl=createInterface({input:process.stdin,output:hidden,terminal:true,historySize:0});
  try {
    const ask=label=>new Promise((resolve,reject)=>{
      process.stderr.write(label);
      const cancelled=()=>reject(new Error('입력이 취소됐습니다.'));
      rl.once('SIGINT',cancelled);
      rl.once('close',cancelled);
      rl.question('',answer=>{rl.off('SIGINT',cancelled);rl.off('close',cancelled);resolve(answer);});
    }).finally(()=>process.stderr.write('\n'));
    const password=await ask('새 Private 비밀번호 (12자 이상, 입력 숨김): ');
    const confirmation=await ask('한 번 더 입력: ');
    if(password!==confirmation)throw new Error('두 입력이 일치하지 않습니다. 기존 비밀번호는 변경되지 않았습니다.');
    await savePrivatePassword(privateConfig,password);
    console.log('Private 비밀번호를 설정했습니다. 서버 재시작 후에도 유지됩니다.');
  } catch(error) {
    console.error(error.message);process.exitCode=1;
  } finally {rl.close();}
}
