import StudyStars from "@/components/study/StudyStars";
import { dailyThought } from "@/lib/dailyThoughts";
import { useEffect, useState } from 'react';
import { ArrowRight, FolderOpen, GraduationCap, Presentation, Settings, Video } from 'lucide-react';
import lotusIcon from '@/assets/new-logo.png';
import './teacher-home.css';

export function teacherHomeContent(now: Date) {
  const hour = now.getHours();
  return { greeting: hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening', thought: dailyThought("teacher", now).text };
}
interface Props {
  onStudent: () => void;
  onBoard: () => void;
  onClass: () => void;
  onFiles: () => void;
  onSettings: () => void;
}
export default function TeacherHome({ onStudent, onBoard, onClass, onFiles, onSettings }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);
  const { greeting, thought } = teacherHomeContent(now);
  const actions = [
    { title: 'Take Class', description: 'Online classes and meetings', Icon: Video, run: onClass },
    { title: 'Subject Files', description: 'Your teaching resources', Icon: FolderOpen, run: onFiles },
    { title: 'Settings', description: 'Teaching preferences', Icon: Settings, run: onSettings },
  ];
  return <main className="at-home achara-study-sky"><StudyStars/>
    <header className="at-home-header">
      <div className="at-home-brand"><img src={lotusIcon} alt="" width={30} height={30}/><div><h1>Āchāra</h1><span>Your teaching companion</span></div></div>
      <button type="button" className="at-home-switch" onClick={onStudent}><GraduationCap size={17}/><span>Student Mode</span></button>
    </header>
    <section className="at-home-greeting" aria-label="Teacher workspace">
      <h2>{greeting}</h2><p>What would you like to teach today?</p>
      <button type="button" className="at-home-board" aria-label="Open Smartboard" onClick={onBoard}><Presentation size={37} strokeWidth={1.8}/></button>
      <h3>Open Smartboard</h3><p className="at-home-board-caption">Your interactive teaching space</p>
    </section>
    <section className="at-home-quick" aria-label="Quick actions">
      <h2>Quick Actions</h2>
      <div className="at-home-actions">{actions.map(({title,description,Icon,run}) => <button type="button" className="at-home-action" key={title} onClick={run}><span className="at-home-action-icon"><Icon size={23}/></span><span className="at-home-action-copy"><strong>{title}</strong><span>{description}</span></span><ArrowRight size={19} className="at-home-arrow"/></button>)}</div>
    </section>
    <section className="at-home-thought" aria-label="Today’s focus"><h2>Today's Focus</h2><p>“{thought}”</p><span className="at-home-thought-author">— Āchāra</span></section>
    <small className="at-home-storage">Board and subject files stay on this device. Online classes use your existing account and room permissions.</small>
  </main>;
}
