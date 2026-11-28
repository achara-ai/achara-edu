// Run after npm ci: node tests/routine-commands.cjs
const ts=require('typescript');const fs=require('fs');const assert=require('node:assert/strict');
const js=ts.transpileModule(fs.readFileSync('src/lib/copilotActions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const m={exports:{}};new Function('exports',js)(m.exports);const {parseRoutineCommand,isTaskDue}=m.exports;const now=new Date(2026,10,26,12);
for(const [q,expected] of [['Add football at 6 pm',['Football','18:00','today','2026-11-26']],['Add football every day at 6 pm',['Football','18:00','daily','2026-11-26']],['Add revision every Monday and Friday at 7 PM',['Revision','19:00','custom','2026-11-26']],['Add maths tomorrow at 08:30',['Maths','08:30','today','2026-11-27']]]){const a=parseRoutineCommand(q,now);assert.deepEqual([a.title,a.time,a.repeat,a.date],expected);}
assert.deepEqual(parseRoutineCommand('Add revision every Monday and Friday at 7 PM',now).weekdays,[1,5]);assert.equal(isTaskDue({scheduledDate:'2026-11-26',repeat:'today'},'2026-11-27'),false);assert.equal(isTaskDue({scheduledDate:'2026-11-26',repeat:'daily'},'2026-11-27'),true);console.log('7 routine assertions passed');
