# VoiceButton lint follow-up

- Replaced untyped `any` Speech Recognition globals with local typed interfaces for the browser API.
- Typed the recognition instance and its result/error event callbacks.
- Moved the language-code lookup to a module-level constant so the listening callback no longer captures a recreated local object.

Validation note: this source patch must be checked in the user's installed environment with `npm run lint`, `npx tsc -p tsconfig.app.json --noEmit`, and `npm run build`. No claim of a clean lint run is made until those commands pass.
