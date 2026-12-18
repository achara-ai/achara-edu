import '@/components/layout/achara-polish.css';
import { useEffect, type ReactNode } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useLocation } from "react-router-dom";
import { meetingWorkspace, rememberTeacherMeeting } from "@/lib/meetingWorkspace";
export default function MeetingWorkspaceLayout({ children }: { children: ReactNode }) {
  const { teacher } = meetingWorkspace(useLocation().pathname);
  useEffect(() => { if (teacher) rememberTeacherMeeting(null); }, [teacher]);
  if (!teacher) return <AppLayout>{children}</AppLayout>;
  return <main className="min-h-screen bg-background text-foreground" data-workspace="teacher">{children}</main>;
}
