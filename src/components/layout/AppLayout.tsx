import {GreenMilestone} from "@/components/green/GreenAchara";
import { ReactNode } from "react";
import Navigation from "./Navigation";
import MiniFocusTimer from "@/components/focus/MiniFocusTimer";
import NowPlayingBar from "@/components/focus/NowPlayingBar";


interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 pb-24">
        {children}
      </main>
      <MiniFocusTimer />
<GreenMilestone/>
      <NowPlayingBar />
      <Navigation />

    </div>
  );
};

export default AppLayout;
