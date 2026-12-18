import type {ReactNode,CSSProperties} from 'react';
import {useLearningProgress} from '@/hooks/useLearningProgress';
import {experience} from '@/lib/learningProgress';
export const levels=[0,1000,3000,7500,15000,30000,60000,100000,200000,500000];
export const names=['Beginner','Explorer','Learner','Scholar','Achiever','Innovator','Mastermind','Āchārya','Visionary','Enlightened'];
export const colors=['#92939b','#48b88a','#659ce8','#a180df','#d78baf','#c28b62','#dfc16f','#e5b647','#a99beb','#e3e1ed'];
export const levelFor=(xp:number)=>levels.reduce((n,v,i)=>xp>=v?i:n,0);
const numerals=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
export function ProfileFrame({level,children}:{level:number;children:ReactNode}){const i=Math.max(0,Math.min(9,level));return <span className="achara-profile-frame" style={{'--frame-color':colors[i],'--frame-light':i===8?'#78c7ed':i===9?'#e4b6ef':'#f5e9df'} as CSSProperties}><span className="achara-frame-content">{children}</span><span className="achara-frame-rank">{numerals[i]}</span></span>}
export function EarnedProfileFrame({owner,children}:{owner:string;children:ReactNode}){const [state]=useLearningProgress(owner);return <ProfileFrame level={levelFor(experience(owner,state).xp)}>{children}</ProfileFrame>}
