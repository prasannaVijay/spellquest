import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadVoiceConfig,selectVoiceTransport} from './docs/realtime-client.mjs';
import {WORDS} from './docs/words.mjs';
import {fresh,stat,startRound,current,newAttempt,applyEvents,grade,skip,mastered} from './docs/engine.mjs';

const html=readFileSync(new URL('./docs/index.html',import.meta.url),'utf8');
const appSource=readFileSync(new URL('./docs/app.mjs',import.meta.url),'utf8').replace(/^import [^\n]+\n/gm,'');
// Mock DOM and WebRTC to exercise the actual app handlers without live audio or API credentials.
function mount({secure=true,local=false,configured=false,reject=false,saved=null}={}){
 const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>[x[1],{id:x[1],hidden:false,disabled:false,checked:false,value:'',textContent:'',innerHTML:'',classList:{toggle(){}},focus(){},addEventListener(){}}]));
 const modes=['diagnostic','detective','dragon','arena'].map(mode=>({dataset:{mode}}));
 let playing=false,mediaCalls=0,exchangeCalls=0,stops=0,stored=saved,scrolls=0;
 const doc={getElementById:id=>ids[id]??null,querySelectorAll:q=>q==='[data-mode]'?modes:[],body:{classList:{toggle(k,v){playing=v}}}};
 const win={isSecureContext:secure,scrollTo(){scrolls++},addEventListener(){}};
 const loc={hostname:local?'localhost':'example.github.io',protocol:local?'http:':'https:'};
 const storage={getItem(){return stored},setItem(k,v){stored=v}};
 const nav={mediaDevices:{getUserMedia:async()=>{mediaCalls++;const track={enabled:true,stop(){stops++}};return {getTracks:()=>[track],getAudioTracks:()=>[track]}}}};
 class Peer{addTrack(){} createDataChannel(){this.channel={readyState:'connecting',send(){},close(){this.readyState='closed'}};return this.channel;}async createOffer(){return {sdp:'v=0 fake offer'}} async setLocalDescription(){} async setRemoteDescription(){this.channel.readyState='open';this.channel.onopen?.();}close(){this.connectionState='closed'}}
 const fetcher=async()=>({ok:true,json:async()=>({configured,childVoiceAllowed:false})});
 const conf=opts=>loadVoiceConfig({...opts,fetcher});
 const exchange=async(sdp,token)=>{exchangeCalls++;if(reject)throw Error('Temporary token expired or rejected.');return 'v=0 mock answer'};
 const fakeFetch=async()=>({ok:true,text:async()=> 'v=0 local answer'});
 const build=new Function('document','window','location','localStorage','navigator','RTCPeerConnection','confirm','setTimeout','clearTimeout','loadVoiceConfig','selectVoiceTransport','exchangeSDP','fetch','AbortSignal','WORDS','fresh','stat','startRound','current','newAttempt','applyEvents','grade','skip','mastered',appSource);
 build(doc,win,loc,storage,nav,Peer,()=>true,()=>1,()=>{},conf,selectVoiceTransport,exchange,fakeFetch,{timeout:()=>({})},WORDS,fresh,stat,startRound,current,newAttempt,applyEvents,grade,skip,mastered);
 return {ids,modes,visible:id=>!ids[id].hidden,stats:()=>({playing,mediaCalls,exchangeCalls,stops,stored,scrolls}),choose:m=>modes.find(x=>x.dataset.mode===m).onclick(),click:id=>ids[id].onclick(),ready:async()=>{for(let i=0;i<8;i++)await Promise.resolve()},token:t=>{ids['adult-confirm'].checked=true;ids['client-token'].value=t;}};
}
test('parent starts after coach choice, no microphone, score updates',async()=>{const b=mount();await b.ready();assert.ok(b.visible('menu'));b.choose('diagnostic');assert.ok(b.visible('choose-coach')&&!b.visible('game')&&!b.stats().stored);b.click('choose-parent');assert.ok(b.visible('game')&&b.visible('stats')&&!b.visible('hero')&&!b.visible('voice-controls'));b.click('correct');assert.ok(b.ids['round-score'].textContent.includes('1 correct'));assert.equal(b.stats().mediaCalls,0);});
test('AI requires acknowledgement and valid token before starting round',async()=>{const b=mount();await b.ready();b.choose('arena');b.click('choose-ai');assert.ok(b.visible('token-setup')&&!b.visible('game'));b.ids['client-token'].value='ek_test';await b.click('connect-start');assert.equal(b.stats().mediaCalls,0);b.token('sk-bad');await b.click('connect-start');assert.ok(b.stats().mediaCalls===0&&!b.stats().stored);b.token('ek_test');await b.click('connect-start');assert.ok(b.visible('game')&&!b.visible('token-setup')&&b.visible('voice-controls'));assert.ok(b.ids['client-token'].value===''&&!b.stats().stored.includes('ek_test'));assert.ok(b.stats().exchangeCalls===1&&!b.ids.record.disabled);});
test('expired token stays in setup without creating a round',async()=>{const b=mount({reject:true});await b.ready();b.choose('diagnostic');b.click('choose-ai');b.token('ek_expired');await b.click('connect-start');assert.ok(b.visible('token-setup')&&!b.visible('game')&&!b.stats().stored);assert.ok(b.ids['setup-status'].textContent.includes('expired'));assert.equal(b.stats().stops,1);});
test('reconnect resumes without resetting current round and attempt',async()=>{const b=mount();await b.ready();b.choose('diagnostic');b.click('choose-ai');b.token('ek_test');await b.click('connect-start');b.ids.answer.value='ABC';b.ids.answer.oninput();const previous=b.stats().stored;b.click('connect');b.click('connect');assert.ok(b.visible('token-setup'));b.token('ek_again');await b.click('connect-start');assert.ok(b.visible('game')&&b.ids.answer.value==='ABC'&&b.stats().stored===previous);});
test('back from token returns coach and clears token',async()=>{const b=mount();await b.ready();b.choose('diagnostic');b.click('choose-ai');b.token('ek_test');b.click('token-back');assert.ok(b.visible('choose-coach')&&!b.stats().stored&&b.ids['client-token'].value==='');b.click('coach-back');assert.ok(b.visible('menu'));});
test('resume asks coach again and preserves scores',async()=>{const b=mount();await b.ready();b.choose('arena');b.click('choose-parent');b.click('correct');b.click('end');assert.ok(b.visible('menu')&&!b.ids.resume.hidden);b.click('resume');assert.ok(b.visible('choose-coach'));b.click('choose-parent');assert.ok(b.ids['round-score'].textContent.includes('1 correct'));});
test('local configured key is optional fallback',async()=>{const b=mount({local:true,configured:true});await b.ready();b.choose('arena');b.click('choose-ai');b.token('');await b.click('connect-start');assert.ok(b.visible('game')&&b.stats().exchangeCalls===0,b.ids['setup-status'].textContent);});
test('insecure browser disables AI but keeps parent mode',async()=>{const b=mount({secure:false});await b.ready();b.choose('arena');assert.ok(b.ids['choose-ai'].disabled);b.click('choose-parent');assert.ok(b.visible('game'));});
