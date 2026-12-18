// Speech-only rendering. Never change the displayed equation or transcript.
const names: Record<string,string> = {
 alpha:'alpha',beta:'beta',gamma:'gamma',delta:'delta',epsilon:'epsilon',theta:'theta',lambda:'lambda',mu:'mu',pi:'pi',rho:'rho',sigma:'sigma',phi:'phi',omega:'omega',Delta:'delta',Sigma:'sigma',Omega:'ohm',
 times:'times',cdot:'times',div:'divided by',pm:'plus or minus',mp:'minus or plus',le:'less than or equal to',leq:'less than or equal to',ge:'greater than or equal to',geq:'greater than or equal to',neq:'not equal to',approx:'approximately equal to',infty:'infinity',rightarrow:'yields',to:'to',leftrightarrow:'in both directions',Rightarrow:'implies',sin:'sine',cos:'cosine',tan:'tangent',log:'log',ln:'natural log',int:'integral',sum:'sum',lim:'limit',partial:'partial',nabla:'del',circ:'degrees',percent:'percent',propto:'proportional to',equiv:'equivalent to',in:'belongs to',notin:'does not belong to',left:'',right:'',displaystyle:'',quad:'',qquad:'',mathrm:'',mathbf:'',mathit:'',text:'',operatorname:'',overrightarrow:'vector',vec:'vector',hat:'hat',bar:'bar',dot:'dot',ddot:'double dot',
};
const symbols: Record<string,string> = {'=':'equals','+':'plus','−':'minus','-':'minus','×':'times','*':'times','·':'times','÷':'divided by','/':'divided by','±':'plus or minus','≤':'less than or equal to','≥':'greater than or equal to','<':'less than','>':'greater than','≠':'not equal to','≈':'approximately equal to','∞':'infinity','√':'square root of','π':'pi','θ':'theta','α':'alpha','β':'beta','γ':'gamma','Δ':'delta','λ':'lambda','μ':'mu','σ':'sigma','ω':'omega','Ω':'ohm','→':'yields','⇌':'reversibly yields','∫':'integral','∑':'sum','∂':'partial','°':'degrees','%':'percent','²':'squared','³':'cubed'};
const supers = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const subs = '₀₁₂₃₄₅₆₇₈₉';
export function mathToSpeech(source:string):string {
 let i=0;
 const out=(x:string)=>x.trim().replace(/\s+/g,' ');
 function space(){while(/\s/.test(source[i]||'')&&i<source.length)i++;}
 function argument(depth:number):string {space(); if(source[i]==='{'){i++;return read('}',depth+1);} if(source[i]==='\\')return command(depth+1); if(i>=source.length)return '';return source[i++];}
 function command(depth:number):string {
   i++; const m=/^[A-Za-z]+/.exec(source.slice(i));
   if(!m){const c=source[i++]||'';return symbols[c]??(/[a-z0-9]/i.test(c)?c:'');}
   const key=m[0];i+=key.length;
   if(['frac','dfrac','tfrac'].includes(key)){const a=argument(depth),b=argument(depth);return a&&b?`fraction, ${a}, divided by ${b}, end fraction`: `${a} ${b}`;}
   if(key==='sqrt'){space();let root='';if(source[i]==='['){i++;root=read(']',depth+1);}const a=argument(depth);return root?`root of order ${root} of ${a}, end root`:`square root of ${a}, end root`;}
   if(key==='begin'||key==='end'){argument(depth);return '';}
   if(key==='ce'||key==='pu')return argument(depth);
   if(key==='overset'||key==='underset'){const a=argument(depth),b=argument(depth);return `${b}, with ${a}`;}
   return names[key]??key;
 }
 function read(end='',depth=0):string {
   if(depth>24){i=source.length;return 'complex expression';}
   let text='';while(i<source.length){const c=source[i];if(end&&c===end){i++;break;}
    if(c==='\\'){text+=' '+command(depth)+' ';continue;}
    i++;
    if(c==='{'){text+=' '+read('}',depth+1)+' ';continue;}
    if(c==='^'||c==='_'){const a=argument(depth);text+=c==='_'?` subscript ${a} `:a==='2'?' squared ':a==='3'?' cubed ':` to the power of ${a}, end power `;continue;}
    if(supers.includes(c)){let n=String(supers.indexOf(c));while(i<source.length&&supers.includes(source[i]))n+=supers.indexOf(source[i++]);text+=n==='2'?' squared ':n==='3'?' cubed ':` to the power of ${n} `;continue;}
    if(subs.includes(c)){let n=String(subs.indexOf(c));while(i<source.length&&subs.includes(source[i]))n+=subs.indexOf(source[i++]);text+=` subscript ${n} `;continue;}
    if(c==='('||c==='['){text+=' open bracket ';continue;}if(c===')'||c===']'){text+=' close bracket ';continue;}
    if(c==='$'||c==='}'||c==='&')continue;
    text+=symbols[c]!==undefined?` ${symbols[c]} `:c;
   }return out(text);
 }
 return read();
}
export function verbalizeMath(input:string):string {
 // Work before NFKC (which erases superscript/subscript semantics).
 const tokens:string[]=[];
 const hold=(speech:string)=>{const n=tokens.push(speech)-1;return `\uE000${n}\uE001`;};
 let s=input.replace(/\[([^\]\n]+)\]\(https?:\/\/[^)]+\)/g,'$1').replace(/```(?:latex|math|tex)\s*\n([\s\S]*?)```/gi,(_,x)=>hold(mathToSpeech(x)))
   .replace(/```[\s\S]*?```/g,' Code example shown on screen. ')
   .replace(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$|(?<![\\$])\$([^$\n]+?)\$(?!\$)/g,(_m,a,b,c,d)=>hold(mathToSpeech(a??b??c??d??'')))
   .replace(/`([^`]+)`/g,(_,x)=>/[=^_≤≥÷×√]|\\[a-z]+/.test(x)?hold(mathToSpeech(x)):x)
   .replace(/(?<![\w])\$\s*(\d+(?:\.\d+)?)(?![\w])/g,'$1 dollars');
 // Plain equations, unicode exponents and ordinary fractions outside TeX.
 s=s.replace(/\b[A-Za-z][A-Za-z0-9]*(?:\s*[=≈≠≤≥]\s*[^\n,;.!?]+)(?=[\n,;.!?]|$)/g,x=>hold(mathToSpeech(x)))
   .replace(/\b\d+\s*\/\s*\d+\b/g,x=>hold(mathToSpeech(x)))
   .replace(/[A-Za-z0-9]+[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+/g,x=>hold(mathToSpeech(x)))
   .replace(/\\(?:\[|\]|\(|\)|\$)/g,' ').replace(/\$+/g,' ');
 for(let depth=0;depth<4&&s.includes('\uE000');depth++)s=s.replace(/\uE000(\d+)\uE001/g,(_,n)=>tokens[Number(n)]||'');
 return s;
}
// Do not release a partially received equation, link, code block or decimal.
export function firstSpeechBoundary(text:string):number {
 for(const m of text.matchAll(/[.!?।॥](?=\s)/g)){
   const end=m.index!+1, prefix=text.slice(0,end);
   if(prefix.trim().length<12||/\b(?:Mr|Mrs|Dr|Prof|e\.g|i\.e|etc)\.$/i.test(prefix))continue;
   const outside=prefix.replace(/```[\s\S]*?```|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g,'');
   if(/[\$\\`]/.test(outside)||/\[[^\]]*$/.test(outside)||/\([^)]*$/.test(outside))continue;
   return end;
 }
 return 0;
}
