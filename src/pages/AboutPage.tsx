import { INDIAN_LANGUAGES } from "@/lib/indianLanguages";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import lotusIcon from "@/assets/new-logo.png";
import mitraLogo from "@/assets/mitra-technologies.webp";
import { ArrowLeft, Sparkles, Target, Heart, Users } from "lucide-react";
import SEO from "@/components/SEO";
import "./AboutPageClassic.css";

const features = [
  { icon: Sparkles, title: "Voice-First Design", description: "Speak naturally to create tasks, generate notes, ask questions and control the app without typing.", tone: "rose" },
  { icon: Target, title: "Deep Focus Mode", description: "Make time for focused learning with a customizable Pomodoro timer, guided focus sessions and study music.", tone: "violet" },
  { icon: Heart, title: "Mindful Learning", description: "Understand concepts at your own pace with AI-generated notes, flashcards, mind maps and interactive 3D laboratory models.", tone: "teal" },
  { icon: Users, title: "Multilingual Support", description: `Choose from ${INDIAN_LANGUAGES.length} language options: ${INDIAN_LANGUAGES.map(l => l.name).join(", ")}. Voice availability depends on the speech provider.`, tone: "gold" },
] as const;

export default function AboutPage() {
  return (
    <AppLayout>
      <SEO title="About Āchāra — Mindful learning, redefined" description="A voice-first study companion built to help students focus, learn and grow mindfully." path="/about" />
      <div className="ac-about" data-about-revision="classic-372">
        <Link to="/more" className="ac-back"><ArrowLeft size={16} aria-hidden="true" /> <span>Back</span></Link>
        <header className="ac-header">
          <div className="ac-logo-wrap">
            <span className="ac-logo-glow" aria-hidden="true" />
            <img src={lotusIcon} alt="Āchāra lotus logo" width={112} height={112} className="ac-logo" />
          </div>
          <h1 className="font-serif">Āchāra</h1>
          <p className="ac-hindi" lang="hi">आचार</p>
          <p className="ac-meaning">Daily routine, discipline</p>
        </header>
        <section className="ac-mission ac-panel" aria-labelledby="ac-mission-title">
          <h2 className="font-serif" id="ac-mission-title">Our Mission</h2>
          <p>Āchāra was created for students who struggle with complex digital tools, language barriers and maintaining focus in a distraction-filled world. We believe learning should be simple, accessible and adaptable to your needs.</p>
        </section>
        <section className="ac-features" aria-labelledby="ac-feature-title">
          <h2 id="ac-feature-title">Key Features</h2>
          <div className="ac-list">
            {features.map(({ icon: Icon, title, description, tone }, i) => (
              <article className={`ac-feature ac-panel ac-${tone}`} key={title} style={{ animationDelay: `${80 + i * 85}ms` }}>
                <div className="ac-icon"><Icon size={25} strokeWidth={1.8} aria-hidden="true" /></div>
                <div className="ac-feature-text"><h3>{title}</h3><p>{description}</p></div>
                <div className="ac-detail" aria-hidden="true">
                  {tone === "rose" ? <div className="ac-wave">{[12,21,32,18,28,14,23,10].map((height,j)=><i key={j} style={{height,animationDelay:`${j * -.16}s`}} />)}</div> :
                   tone === "violet" ? <div className="ac-dial"><span>25:00</span></div> :
                   tone === "teal" ? <div className="ac-paper"><i/><i/><i/></div> :
                   <div className="ac-greetings"><span lang="hi">नमस्ते</span><span lang="kn">ನಮಸ್ಕಾರ</span><span>Hello</span></div>}
                </div>
              </article>
            ))}
          </div>
        </section>
        <figure className="ac-quote">
          <blockquote className="font-serif">“Small steps, taken consistently, lead to extraordinary results.”</blockquote>
          <figcaption>— The Āchāra Philosophy</figcaption>
        </figure>
        <footer className="ac-footer">
          <p>Made with 🪷 for students everywhere</p>
          <div className="ac-maker"><span>Made by</span><img src={mitraLogo} alt="Mitra Technologies" width={128} height={85} loading="lazy" /></div>
          <p className="ac-version">Version 2.0.0</p>
        </footer>
      </div>
    </AppLayout>
  );
}
