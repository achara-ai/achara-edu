import { useNavigate } from 'react-router-dom';
import { Presentation } from 'lucide-react';
export default function TeacherModeEntry(){const navigate=useNavigate();return <button type="button" aria-label="Enter Teacher Mode" title="Open Teacher Mode" className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-2 text-xs text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary" onClick={()=>navigate('/teacher')}><Presentation className="h-4 w-4"/><span className="hidden sm:inline">Teacher</span></button>}
