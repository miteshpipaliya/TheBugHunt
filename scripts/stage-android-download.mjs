import {mkdir,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const url='https://raw.githubusercontent.com/miteshpipaliya/Kiro/a14e3e13fb438e401d835dd7c8fbd44c658c968c/downloads/Kiro-test.apk';
const size=6055267,sha='f1a757f7d74253c942a77b35cf797681c2ceabe5419a91e9d4919ad3d9feee79';
let bytes;
for(let attempt=0;attempt<3;attempt++){
 try{const r=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error'});if(!r.ok)throw Error('APK source HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length!==size||createHash('sha256').update(b).digest('hex')!==sha)throw Error('APK checksum or size mismatch');bytes=b;break;}catch(e){if(attempt===2)throw e;console.warn('APK staging retry:',e.message);await new Promise(r=>setTimeout(r,1000*(attempt+1)));}
}
await mkdir('downloads',{recursive:true});await writeFile('downloads/Kiro-test.apk.tmp',bytes);await rename('downloads/Kiro-test.apk.tmp','downloads/Kiro-test.apk');console.log('Verified Android APK:',bytes.length,'bytes',sha);
