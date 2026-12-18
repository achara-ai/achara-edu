import type {ReactNode} from "react";
export default function LearningHero({art,title,description,children}:{art:string;title:string;description:string;children?:ReactNode}){
 return <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card text-foreground min-h-44">
 <img src={`/learning-v210/${art}.webp`} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-full sm:w-3/5 object-cover opacity-75"/>
 <div className="absolute inset-0" style={{background:"linear-gradient(90deg,hsl(var(--card)) 0%,hsl(var(--card) / .96) 32%,hsl(var(--card) / .63) 62%,hsl(var(--card) / .18) 100%)"}}/>
 <div className="relative p-5 sm:p-7 max-w-xl space-y-3"><h1 className="font-serif text-2xl sm:text-3xl">{title}</h1><p className="text-sm max-w-md text-foreground/90">{description}</p>{children}</div>
 </section>;
}
