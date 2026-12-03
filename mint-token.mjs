import {createSession} from './realtime-config.mjs';
import {pathToFileURL} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';
export async function mintClientSecret(key,model='gpt-realtime-2.1',fetcher=fetch){
  if(!/^sk-\S+$/.test(key||''))throw new Error('A valid OpenAI API key is required.');
  const response=await fetcher('https://api.openai.com/v1/realtime/client_secrets',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({expires_after:{anchor:'created_at',seconds:600},session:createSession(model)}),signal:AbortSignal.timeout(30000),redirect:'error'});
  if(!response.ok)throw new Error(`OpenAI token creation failed (${response.status}). Check API access and billing.`);
  const data=await response.json();
  if(!/^ek_[A-Za-z0-9_-]+$/.test(data.value||'')||!Number.isFinite(data.expires_at))throw new Error('Invalid client secret response.');
  return {value:data.value,expires_at:data.expires_at};
}
async function main(){
  console.log('SpellQuest adult voice lab. Use only your own adult voice. Never use this token for child audio.');
  if(!process.stdin.isTTY)throw new Error('Run this command interactively in a terminal.');
  const confirm=createInterface({input:process.stdin,output:process.stdout});
  const accepted=await confirm.question('Type ADULT to confirm: ');confirm.close();
  if(accepted.trim()!=='ADULT')throw new Error('Adult confirmation required.');
  let key=process.env.OPENAI_API_KEY;
  if(!key){
    process.stdout.write('OpenAI API key (hidden): ');
    const muted=new Writable({write(_chunk,_encoding,callback){callback();}});
    const rl=createInterface({input:process.stdin,output:muted,terminal:true});
    rl.on('SIGINT',()=>{rl.close();process.exit(130);});
    key=(await rl.question('')).trim();rl.close();process.stdout.write('\n');
  }
  try{const token=await mintClientSecret(key,process.env.OPENAI_REALTIME_MODEL||'gpt-realtime-2.1');console.log('\nPaste this temporary token into SpellQuest (do not share it):\n'+token.value+'\nExpires: '+new Date(token.expires_at*1000).toLocaleString());}finally{key=undefined;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
