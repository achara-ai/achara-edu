import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { teacherMeetingReturn } from '@/lib/meetingWorkspace';
import PageSkeleton from '@/components/ui/PageSkeleton';

/**
 * Authentication only: the profile remains available from Settings but is
 * never forced open during sign-in. SMS onboarding is deferred until launch.
 */
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const returnPath = teacherMeetingReturn(location.pathname);
  if (loading) return <PageSkeleton />;
  if (!user) return <Navigate to={returnPath ? `/auth?teacherReturn=${encodeURIComponent(returnPath)}` : "/auth"} replace />;
  return <>{children}</>;
}
