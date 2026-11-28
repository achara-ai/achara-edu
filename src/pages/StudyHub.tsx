import AppLayout from '@/components/layout/AppLayout';
import { Link } from 'react-router-dom';
import { Sparkles,BookOpen,BookHeart,ArrowRight } from 'lucide-react';
const sections=[
{path:'simulations',name:'Virtual Science Laboratory',
description:'Interactive 3D anatomy, molecules, physics experiments and computer science exercises',
icon:Sparkles},
{path:'generate',name:'Generate content',description:'AI notes, diagrams, flashcards, summaries and question solving',icon:Sparkles},{path:'courses',name:'Courses & My Library',description:'Create personal courses and keep your study notes',icon:BookOpen},{path:'gita',name:'Bhagavad Gita',description:'Sanskrit verses and regional-language learning',icon:BookHeart},{path:'audio',name:'Notes to Audio',description:'Listen to your uploaded study material',icon:BookOpen}];
export default function StudyHub(){return <AppLayout><main className="p-6 space-y-4"><h1 className="text-3xl font-serif">Study</h1><p className="text-muted-foreground">Your learning space</p>{sections.map(({path,name,description,icon:Icon})=><Link key={path} to={'/study/'+path} className="glass-card rounded-2xl p-5 flex gap-4 items-center hover:shadow-glow"><span className="lotus-gradient rounded-xl p-3 text-primary-foreground"><Icon/></span><span className="flex-1"><strong>{name}</strong><span className="block text-sm text-muted-foreground">{description}</span></span><ArrowRight className="text-muted-foreground"/></Link>)}<Link to="/camera-solver" className="block text-sm text-primary">Camera question solver</Link><Link to="/study/generate" className="block text-sm text-primary">Continue recent AI study work</Link></main></AppLayout>}
