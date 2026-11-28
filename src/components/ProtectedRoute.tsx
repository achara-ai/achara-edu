import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import PageSkeleton from '@/components/ui/PageSkeleton';

/**
 * Authentication only: the profile remains available from Settings but is
 * never forced open during sign-in. SMS onboarding is deferred until launch.
 */
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSkeleton />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}
