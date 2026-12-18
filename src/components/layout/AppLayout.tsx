import './achara-polish.css';
import {GreenMilestone} from "@/components/green/GreenAchara";
import { ReactNode, useEffect } from "react";
import {useLocation} from "react-router-dom";
import StudyStars from "@/components/study/StudyStars";
import Navigation from "./Navigation";
import MiniFocusTimer from "@/components/focus/MiniFocusTimer";
import NowPlayingBar from "@/components/focus/NowPlayingBar";


interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  const {pathname}=useLocation();
  const sharedSky=["/","/routines","/focus","/more"].includes(pathname.replace(/\/$/, "") || "/");
  useEffect(()=>{const update=()=>document.documentElement.toggleAttribute('data-achara-reduced-motion',localStorage.getItem('achara-background-motion')==='false');update();window.addEventListener('achara:preferences',update);return()=>window.removeEventListener('achara:preferences',update)},[]);
  return (
    <div className="achara-layout min-h-screen flex flex-col">
      <main className="achara-main flex-1 pb-28 min-w-0">
        {sharedSky?<div className="achara-study-sky achara-shared-sky"><StudyStars/>{children}</div>:children}
      </main>
      <MiniFocusTimer />
<GreenMilestone/>
      <NowPlayingBar />
      <Navigation />

    </div>
  );
};

export default AppLayout;
