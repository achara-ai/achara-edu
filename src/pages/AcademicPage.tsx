import AcademicTutor from '@/components/study/AcademicTutor';
import {Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
export default function AcademicPage(){const {user}=useAuth();return <AppLayout><div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5"><Link to="/study" className="text-sm text-primary">← Study</Link><AcademicTutor key={user?.id} owner={user?.id||'local-guest'}/></div></AppLayout>}
