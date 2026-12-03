export const fresh = () => ({stats:{},xp:0,streak:0,best:0,history:[],round:null});
export const stat = (state,w) => state.stats[w] || {correct:0,wrong:0,run:0,last:null,oral:false,days:[],needsReview:false};
export const shuffle=(a,rand=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export function startRound(state, words, mode, rand=Math.random){
 const all=words.map(w=>w.word), weak=all.filter(w=>stat(state,w).needsReview), unseen=all.filter(w=>!stat(state,w).last);
 let queue=mode==='detective'||mode==='dragon'?weak:mode==='diagnostic'?shuffle(unseen,rand):shuffle(all,rand);
 if(mode==='diagnostic'&&!queue.length)queue=shuffle(all,rand);
 state.round={mode,queue:shuffle(queue,rand),initial:queue.length,done:0,correct:0,wrong:0,skipped:0}; return state.round;
}
export const current = state => state.round?.queue[0] || null;
export const newAttempt = () => ({letters:'',prefix:'',conflict:false,unclear:false});
// Ordered operations preserve spoken letter history. The model does not get the target.
export function applyEvents(attempt,events,strict=false){
 const next={...attempt}, clues=[]; let finish=false,wait=false;
 if(!Array.isArray(events)||events.length>40)return {attempt:{...next,unclear:true},clues,finish:false,wait:false};
 for(const e of events){if(!e||typeof e.action!=='string')continue;
  switch(e.action){
   case 'append': {const s=String(e.letters||'').toUpperCase();if(!/^[A-Z]{1,50}$/.test(s)||next.letters.length+s.length>80){next.unclear=true;break}next.letters+=s;if(strict&&next.prefix&&!next.prefix.startsWith(next.letters)&&!next.letters.startsWith(next.prefix))next.conflict=true;break;}
   case 'restart': if(strict&&next.letters.length>next.prefix.length)next.prefix=next.letters;next.letters='';next.unclear=false;finish=false;break;
   case 'unclear':next.unclear=true;break;
   case 'repeat':case 'meaning':case 'sentence':clues.push(e.action);break;
   case 'finish':finish=true;wait=false;break;
   case 'wait':wait=true;finish=false;break;
  }
 }
 return {attempt:next,clues,finish,wait};
}
export function grade(state, answer, {judge=null,oral=false,conflict=false,day=new Date().toLocaleDateString('en-CA')}={}){
 const r=state.round,w=current(state);if(!r||!w)throw Error('No active word');
 const a=String(answer||'').toUpperCase();if(judge===null&&!/^[A-Z]+$/.test(a))throw Error('Confirm letters first');
 const correct=judge===null?(!conflict&&a===w.toUpperCase()):!!judge;
 const s={...stat(state,w),days:[...stat(state,w).days]};s.last=day;
 if(correct){s.correct++;s.run++;s.oral ||= oral;if(!s.days.includes(day))s.days.push(day);s.needsReview=s.needsReview&&s.run<2;state.xp+=10;state.streak++;state.best=Math.max(state.best,state.streak);r.correct++;}else{s.wrong++;s.run=0;s.needsReview=true;state.streak=0;r.wrong++;}
 state.stats[w]=s;state.history.push({word:w,correct,oral,day,mode:r.mode});if(state.history.length>1000)state.history.shift();r.done++;r.queue.shift();
 if(r.mode==='dragon'&&!correct){const i=Math.min(3,r.queue.length);r.queue.splice(i,0,w)}
 return {word:w,correct,conflict};
}
export function skip(state){const r=state.round;if(!current(state))return;r.queue.shift();r.done++;r.skipped++;}
export const mastered=(state,w)=>{const s=stat(state,w);return s.run>=2&&s.days.length>=2&&s.oral&&!s.needsReview};
