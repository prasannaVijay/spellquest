# SpellQuest 🐝

A local-first spelling bee game with an optional OpenAI Realtime speech interpreter. The exact 50 words are transcribed from the supplied 2026–2027 third-grade One Bee sheet. Practice definitions, sentences and mnemonic cues are original aids, not official Scripps content. For `lead`, we use the verb pronounced like `leed`; the supplied sheet does not specify which sense is intended.

## Run locally (Node.js 22+)

```sh
npm start
```

Open http://localhost:3000 on the same computer. No dependencies, build step, or account needed for parent-judge mode. The server binds to loopback only; do not expose this development server to the public internet. Use a local English system voice when available, or the parent can read the word using the judge controls. Progress is saved in the browser's local storage. Reset progress from the parent dashboard.

## GitHub Pages (static parent-judge game)

Push this repository to GitHub, then set Settings > Pages > Build and deployment to Deploy from a branch, `main`, `/docs`. The page works without Node.js or an API key. The AI microphone is disabled on static hosting. Do not publish a real `.env` file. GitHub Pages is normally public even for a private source repository; the word bank and practice hints are visible to visitors. Progress is stored locally in each browser. A hosted Realtime backend is not included: the Node server remains localhost-only on purpose. A future hosted version needs authenticated access, HTTPS, origin checks, usage limits and child-data safeguards before enabling voice.

## Adult-only Realtime test

Copy `.env.example` to `.env`, set `OPENAI_API_KEY` to your own API key, and restart `npm start`. Never commit `.env` or paste your key into browser code. Select **AI voice lab (adult testing only)** and confirm that an adult is speaking. Connect the microphone, tap Start speaking, speak or pause freely, and tap Finish speaking. Check the captured letters before grading. You may continue recording the same attempt, restart, or request clues. The AI does not receive the target spelling. It returns ordered speech events; the app calculates exact-match grades. API usage is billed separately. Disconnect when done.

The app uses the Realtime GA unified WebRTC `/v1/realtime/calls` endpoint. The model defaults to `gpt-realtime-2.1`, configurable in `.env`. Manual start/finish avoids automatic VAD cutting off a thoughtful pause. The browser uses local TTS, and the Realtime session uses text/function output only; arbitrary AI speech is not played to children. Tool interpretation is probabilistic: always verify the captured letters. A parent can override via judge controls. No audio or transcripts are written to application storage. The provider may retain data under its own policies.

## Important: child privacy and safety

OpenAI's under-18 API guidance requires Zero Data Retention (ZDR) before processing personal data of children under 13 or the applicable digital-consent age. A child's voice may be personal data. Child AI microphone access is disabled by default on both UI and server. Use the parent-judge mode with a child unless OpenAI has approved and enabled ZDR for the API project, all applicable laws are satisfied, and appropriate parental supervision and safeguards are in place. Only then set `ZDR_CONFIRMED=true`; this variable is an operator attestation, not an API verification or a way to enable ZDR. Do not use the adult lab with a child. For wider distribution, add proper authentication, age assurance, parental consent, safety review, monitoring, abuse controls and HTTPS. This is a personal prototype, not a production children's service.

- https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance
- https://developers.openai.com/api/docs/guides/your-data
- https://developers.openai.com/api/docs/guides/voice-webrtc?voice-api=realtime
- https://developers.openai.com/api/docs/guides/realtime-conversations

## Four modes

- Diagnostic: test previously unseen words (or all 50 once they've been tested).
- Detective: show the mnemonic for a missed word, then hide it and recall.
- Dragon: missed words reappear after up to three other words if missed again. A flagged word needs two consecutive correct recalls to clear the review flag.
- Championship: shuffled 50-word oral mock bee. Restarting may not change previously spoken letters; wrong answers do not eliminate the player in this practice implementation. Check actual school rules. Parent controls override automatic grading.

The game tracks XP, streak, recall, missed words and mastery. Mastery requires two correct recalls in a row, successful recall on at least two days, and recorded oral practice. Parent-led marking counts as oral practice; typed practice alone does not. A skipped word does not count as correct or incorrect.

## Test

```sh
npm test
```

Unit tests cover the exact word list, ordered speech events, competition restarts, unclear speech, missed-word retries, skips and exact scoring. Local HTTP smoke test passed. Live WebRTC/OpenAI speech recognition and device-specific audio were not tested; no API key was supplied. Browser navigation was blocked by the execution environment. The microphone feature needs validation with an adult voice before use. The local interface is responsive, but the loopback server is only accessible from its host; an iPad on another device would require a secure deployment with authentication and HTTPS.
