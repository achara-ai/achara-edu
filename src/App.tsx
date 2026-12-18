import StudyStopwatch from "@/components/focus/StudyStopwatch";
import GreenPage from "./pages/GreenPage";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Component, lazy, Suspense, type ComponentType, type ErrorInfo, type ReactNode, useEffect, useState } from "react";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { Button } from "@/components/ui/button";
import FloatingCopilot from "@/components/copilot/FloatingCopilot";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import FocusTimerProvider from "@/contexts/FocusTimerContext";
import StudyAudioProvider from "@/contexts/StudyAudioContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import FocusPage from "./pages/FocusPage";
import { pendingTeacherMeeting, rememberTeacherMeeting } from "@/lib/meetingWorkspace";

const CHUNK_RECOVERY_KEY = "achara-chunk-recovery-path";

const refreshAfterChunkFailure = async () => {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
    await Promise.all(registrations.map((registration) => registration.unregister().catch(() => false)));
  }
  if ("caches" in window) {
    const cacheNames = await caches.keys().catch(() => []);
    await Promise.all(
      cacheNames
        .filter((name) => name.startsWith("workbox-precache"))
        .map((name) => caches.delete(name).catch(() => false)),
    );
  }

  const freshUrl = new URL(window.location.href);
  freshUrl.searchParams.set("__achara_reload", Date.now().toString());
  window.location.replace(freshUrl.toString());
};

const lazyPage = (load: () => Promise<{ default: ComponentType }>) =>
  lazy(async () => {
    try {
      const page = await load();
      if (typeof window !== "undefined") {
        const recoveryPath = window.location.pathname;
        try {
          if (sessionStorage.getItem(CHUNK_RECOVERY_KEY) === recoveryPath) {
            sessionStorage.removeItem(CHUNK_RECOVERY_KEY);
            const url = new URL(window.location.href);
            if (url.searchParams.has("__achara_reload")) {
              url.searchParams.delete("__achara_reload");
              window.history.replaceState(window.history.state, "", url.toString());
            }
          }
        } catch {
          // A blocked session store must not prevent the page from loading.
        }
      }
      return page;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isChunkLoadError = /failed to fetch dynamically imported module|importing a module script failed|chunkloaderror/i.test(message);
      if (typeof window !== "undefined" && isChunkLoadError) {
        const recoveryPath = window.location.pathname;
        try {
          if (sessionStorage.getItem(CHUNK_RECOVERY_KEY) !== recoveryPath) {
            sessionStorage.setItem(CHUNK_RECOVERY_KEY, recoveryPath);
            await refreshAfterChunkFailure();
            return await new Promise<never>(() => {});
          }
        } catch {
          // Fall through to the visible reload screen if storage is unavailable.
        }
      }
      throw error;
    }
  });

class PageLoadBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.error("Page failed to load", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-xl font-semibold text-foreground">This page didn’t load</h1>
          <p className="max-w-sm text-sm text-muted-foreground">Please reload and try again.</p>
          <Button
            onClick={() => {
              try {
                sessionStorage.removeItem(CHUNK_RECOVERY_KEY);
              } catch {
                // The fresh URL below remains a usable fallback when storage is blocked.
              }
              void refreshAfterChunkFailure();
            }}
          >
            Reload page
          </Button>
        </main>
      );
    }
    return this.props.children;
  }
}

const AuthPage = lazyPage(() => import("./pages/AuthPage"));
const PublicInfoPage = lazyPage(() => import("./pages/PublicInfoPage"));
const TeacherSmartboard = lazyPage(() => import("./components/teacher/Smartboard"));
const Index = lazyPage(() => import("./pages/Index"));
const RoutinesPage = lazyPage(() => import("./pages/RoutinesPage"));
const AnalysisPage = lazyPage(() => import("./pages/AnalysisPage"));
const AcademicPage = lazyPage(() => import("./pages/AcademicPage"));
const StudyHub = lazyPage(() => import("./pages/StudyHub"));
const StudyExtras = lazyPage(() => import("./pages/StudyExtras"));
const StudyPage = lazyPage(() => import("./pages/StudyPage"));
const FocusHistoryPage = lazyPage(() => import("./pages/FocusHistoryPage"));
const FocusTimerPage = lazyPage(() => import("./pages/FocusTimerPage"));
const FocusMusicPage = lazyPage(() => import("./pages/FocusMusicPage"));
const FocusMeetingsPage = lazyPage(() => import("./pages/FocusMeetingsPage"));
const FocusAnalysisPage = lazyPage(() => import("./pages/FocusAnalysisPage"));
const FocusRoomPage = lazyPage(() => import("./pages/FocusRoomPage"));
const MorePage = lazyPage(() => import("./pages/MorePage"));
const ReviewsPage = lazyPage(() => import("./pages/ReviewsPage"));
const InstallPage = lazyPage(() => import("./pages/InstallPage"));
const AboutPage = lazyPage(() => import("./pages/AboutPage"));
const ResourcesPage = lazyPage(() => import("./pages/ResourcesPage"));
const SettingsPage = lazyPage(() => import("./pages/SettingsPage"));
const ProfilePage = lazyPage(() => import("./pages/ProfilePage"));
const LanguagePage = lazyPage(() => import("./pages/LanguagePage"));
const CameraSolverPage = lazyPage(() => import("./pages/CameraSolverPage"));
const NotFound = lazyPage(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function FileDropSupport(){useEffect(()=>{
 const find=(e:DragEvent)=>{const t=e.target;if(!(t instanceof Element))return null;const label=t.closest('label');const input=t instanceof HTMLInputElement&&t.type==='file'?t:label?.querySelector<HTMLInputElement>('input[type=file]');return input&&!input.disabled?input:null};
 const over=(e:DragEvent)=>{if(find(e)&&e.dataTransfer?.types.includes('Files'))e.preventDefault()};
 const drop=(e:DragEvent)=>{const input=find(e);if(!input||!e.dataTransfer?.files.length)return;e.preventDefault();e.stopPropagation();const transfer=new DataTransfer();const accept=input.accept.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);for(const f of Array.from(e.dataTransfer.files)){if(accept.length&&!accept.some(a=>a.startsWith('.')?f.name.toLowerCase().endsWith(a):a.endsWith('/*')?f.type.startsWith(a.slice(0,-1)):f.type===a))continue;transfer.items.add(f);if(!input.multiple)break}if(transfer.files.length){input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))}};
 document.addEventListener('dragover',over,true);document.addEventListener('drop',drop,true);return()=>{document.removeEventListener('dragover',over,true);document.removeEventListener('drop',drop,true)}},[]);return null;}
function GlobalCopilot(){const {user,loading}=useAuth();const location=useLocation();return !loading&&user&&location.pathname!=="/auth"&&!location.pathname.startsWith("/teacher")?<FloatingCopilot key={user.id}/>:null;}

function StudentHomeOrTeacherInvite() {
  const [target] = useState(pendingTeacherMeeting);
  useEffect(() => { rememberTeacherMeeting(null); }, []);
  return target ? <Navigate to={target} replace /> : <Index />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <FocusTimerProvider>
        <StudyAudioProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <PageLoadBoundary>
              <Suspense fallback={<PageSkeleton />}>
                <Routes>
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/terms" element={<PublicInfoPage />} />
                  <Route path="/privacy" element={<PublicInfoPage />} />
                  <Route path="/welcome" element={<PublicInfoPage />} />
                  <Route path="/" element={<ProtectedRoute><StudentHomeOrTeacherInvite /></ProtectedRoute>} />
                  <Route path="/teacher" element={<ProtectedRoute><TeacherSmartboard /></ProtectedRoute>} />
                  <Route path="/teacher/meetings" element={<ProtectedRoute><FocusMeetingsPage key="teacher-meetings" /></ProtectedRoute>} />
                  <Route path="/teacher/meetings/:code" element={<ProtectedRoute><FocusRoomPage key="teacher-room" /></ProtectedRoute>} />
                  <Route path="/routines" element={<ProtectedRoute><RoutinesPage /></ProtectedRoute>} />
                  <Route path="/study/analysis" element={<ProtectedRoute><AnalysisPage /></ProtectedRoute>} />
                  <Route path="/study/academic" element={<ProtectedRoute><AcademicPage /></ProtectedRoute>} />
                  <Route path="/study" element={<ProtectedRoute><StudyHub /></ProtectedRoute>} />
                  <Route path="/study/generate" element={<ProtectedRoute><StudyPage /></ProtectedRoute>} />
                  <Route path="/study/:section" element={<ProtectedRoute><StudyExtras /></ProtectedRoute>} />
                  <Route path="/focus" element={<ProtectedRoute><FocusPage /></ProtectedRoute>} />
                  <Route path="/focus/history" element={<ProtectedRoute><FocusHistoryPage /></ProtectedRoute>} />
                  <Route path="/focus/timer" element={<ProtectedRoute><FocusTimerPage /></ProtectedRoute>} />
                  <Route path="/focus/music" element={<ProtectedRoute><FocusMusicPage /></ProtectedRoute>} />
                  <Route path="/focus/analysis" element={<ProtectedRoute><FocusAnalysisPage /></ProtectedRoute>} />
                  <Route path="/focus/meetings" element={<ProtectedRoute><FocusMeetingsPage key="student-meetings" /></ProtectedRoute>} />
                  <Route path="/focus/meetings/:code" element={<ProtectedRoute><FocusRoomPage key="student-room" /></ProtectedRoute>} />
                  <Route path="/more" element={<ProtectedRoute><MorePage /></ProtectedRoute>} />
                  <Route path="/green" element={<ProtectedRoute><GreenPage /></ProtectedRoute>} />
                  <Route path="/reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
                  <Route path="/install" element={<ProtectedRoute><InstallPage /></ProtectedRoute>} />
                  <Route path="/about" element={<ProtectedRoute><AboutPage /></ProtectedRoute>} />
                  <Route path="/resources" element={<ProtectedRoute><ResourcesPage /></ProtectedRoute>} />
                  <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                  <Route path="/settings/language" element={<ProtectedRoute><LanguagePage /></ProtectedRoute>} />
                  <Route path="/camera-solver" element={<ProtectedRoute><CameraSolverPage /></ProtectedRoute>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </PageLoadBoundary>
            <GlobalCopilot/><StudyStopwatch/><FileDropSupport/>
          </BrowserRouter>
        </TooltipProvider>
        </StudyAudioProvider>
      </FocusTimerProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
