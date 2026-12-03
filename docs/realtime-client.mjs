export function validateClientSecret(value) {
  const token=String(value||'').trim();
  if(!/^ek_[A-Za-z0-9_-]+$/.test(token)) throw new Error('Enter a temporary ek_ token from npm run token, never a permanent API key.');
  return token;
}
export async function exchangeSDP(sdp,secret,fetcher=fetch) {
  const token=validateClientSecret(secret);
  const response=await fetcher('https://api.openai.com/v1/realtime/calls',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/sdp'},body:sdp,signal:AbortSignal.timeout(30000),cache:'no-store',redirect:'error'});
  if(!response.ok)throw new Error(response.status===401||response.status===403?'Temporary token expired or rejected. Generate a new token.':`OpenAI connection failed (${response.status}). Try a fresh token.`);
  const answer=await response.text();
  if(!answer.startsWith('v=0'))throw new Error('Invalid Realtime SDP response.');
  return answer;
}
