import {randomBytes} from 'node:crypto';
import {existsSync,writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('.local',{recursive:true});
if(!existsSync('.env')){
 const db=randomBytes(24).toString('hex'),pass=randomBytes(18).toString('base64url');
 writeFileSync('.env',[
  'DATABASE_URL=postgresql://atlas:'+db+'@127.0.0.1:55439/atlas','POSTGRES_PASSWORD='+db,
  'OWNER_EMAIL=owner@atlas.local','OWNER_PASSWORD='+pass,''
 ].join('\n'),{mode:0o600,flag:'wx'});
}
console.log('Local environment ready. Sign-in credentials are in .env.');
