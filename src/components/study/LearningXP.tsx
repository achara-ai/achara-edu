import {levelFor,levels,names} from "./Achievements";
import {Link} from "react-router-dom";
import {Trophy,BookOpen,Clock3,CheckCircle2} from "lucide-react";
import {useAuth} from "@/contexts/AuthContext";
import {useLearningProgress} from "@/hooks/useLearningProgress";
import {experience} from "@/lib/learningProgress";
export default function LearningXP({compact=false}:{compact?:boolean}){
 const {user}=useAuth();const owner=user?.id||"local-guest";
 const [s]=useLearningProgress(owner);const p=experience(owner,s);const level=levelFor(p.xp)+1;
 if(compact)return <Link to="/study/analysis" title="Learning experience" className="inline-flex items-center gap-1 rounded-lg border bg-card/60 px-2 py-1 text-xs"><Trophy className="w-3.5 h-3.5 text-amber-500"/>{p.xp} XP</Link>;
 const badges=[{name:"First session",earned:p.minutes>0,Icon:Clock3},{name:"First lesson",earned:p.lessons>0,Icon:BookOpen},{name:"Ten lessons",earned:p.lessons>=10,Icon:CheckCircle2}];
 return <section className="glass-card rounded-2xl p-5 space-y-3"><div className="flex justify-between gap-3"><div><h2 className="text-xl">Learning progress</h2><p className="text-xs text-muted-foreground">Private progress on this device</p></div><div className="text-right"><strong>{p.xp} XP</strong><p className="text-xs">Level {level} · {names[level-1]}</p></div></div><progress className="w-full" aria-label="Progress to next level" value={level===10?1:p.xp-levels[level-1]} max={level===10?1:levels[level]-levels[level-1]}/><p className="text-xs text-muted-foreground">{p.lessons} skill lessons · {p.verses} verse assessments · {p.minutes} logged study minutes</p><div className="flex flex-wrap gap-2">{badges.map(({name,earned,Icon})=><span key={name} className={"border rounded-xl p-2 text-xs flex items-center gap-1 "+(earned?"text-primary":"text-muted-foreground")}><Icon className="w-4 h-4"/>{name} {earned?"✓":"· Locked"}</span>)}</div><Link className="text-sm text-primary" to="/study/analysis">Open analysis →</Link></section>
}
