import http from 'node:http';import {readFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';
const port=Number(process.env.PORT||3000),host='127.0.0.1';
const key=process.env.OPENAI_API_KEY, zdr=process.env.ZDR_CONFIRMED==='true';
import {createSession} from './realtime-config.mjs';
const session=createSession(process.env.OPENAI_REALTIME_MODEL||'gpt-realtime-2.1');
const files={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/engine.mjs':'engine.mjs','/words.mjs':'words.mjs','/style.css':'style.css','/realtime-client.mjs':'realtime-client.mjs'};
const types={html:'text/html; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
let lastCall=0, connecting=false;
const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','microphone=(self)');const json=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
 try{const path=new URL(req.url,'http://localhost').pathname;
 if(req.method==='GET'&&path==='/api/config')return json(200,{configured:!!key,childVoiceAllowed:!!key&&zdr});
 if(req.method==='POST'&&path==='/api/session'){
  const origin=req.headers.origin;if(!origin||origin!==`http://${req.headers.host}`||!['localhost','127.0.0.1'].includes(new URL(origin).hostname))return json(403,{error:'Local same-origin requests only.'});
  if(!key)return json(503,{error:'Set OPENAI_API_KEY in .env and restart.'});
  const audience=req.headers['x-spellquest-audience'];if(audience!=='adult'&&!(audience==='child'&&zdr))return json(403,{error:'Child microphone access requires approved and enabled Zero Data Retention.'});
  if(connecting||Date.now()-lastCall<2500)return json(429,{error:'Please retry shortly.'});
  let chunks=[],length=0;for await(const c of req){length+=c.length;if(length>100000)return json(413,{error:'Offer too large.'});chunks.push(c)}const sdp=Buffer.concat(chunks).toString();if(!sdp.startsWith('v=0'))return json(400,{error:'Invalid SDP.'});
  connecting=true;lastCall=Date.now();try{const form=new FormData();form.set('sdp',sdp);form.set('session',JSON.stringify(session));const upstream=await fetch('https://api.openai.com/v1/realtime/calls',{method:'POST',headers:{Authorization:`Bearer ${key}`},body:form,signal:AbortSignal.timeout(30000)});if(!upstream.ok){console.error('Realtime session rejected:',upstream.status);return json(502,{error:`OpenAI rejected session (${upstream.status}). Check model, API key and project access.`})}res.writeHead(200,{'Content-Type':'application/sdp'});return res.end(await upstream.text());}finally{connecting=false;}
 }
 if(req.method==='GET'&&files[path]){const f=files[path];res.writeHead(200,{'Content-Type':types[f.split('.').at(-1)],'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' https://api.openai.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});return res.end(await readFile(new URL(`./docs/${f}`,import.meta.url)));}
 return json(404,{error:'Not found'});
 }catch(e){console.error('Request failed:',e.name);if(!res.headersSent)json(500,{error:'Request failed. Check server console.'});else res.end();}
});server.listen(port,host,()=>console.log(`SpellQuest: http://localhost:${port} | Realtime ${key?'configured':'disabled'} | child microphone ${zdr&&key?'operator-confirmed ZDR':'disabled'}`));
