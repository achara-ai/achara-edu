export type Control={name:string;min:number;max:number;step:number;initial:number};
const c=(name:string,min:number,max:number,step:number,initial:number):Control=>({name,min,max,step,initial});
export const controls:Record<string,Control[]>={
 'food-chain':[c('Producer energy (kJ)',100,10000,100,1000),c('Transfer efficiency (%)',5,20,1,10)],
 inheritance:[c('Parent 1 A alleles',0,2,1,1),c('Parent 2 A alleles',0,2,1,1)],
 speed:[c('Speed (m/s)',1,20,1,5),c('Time (s)',1,20,1,6)],force:[c('Force (N)',1,50,1,20),c('Mass (kg)',1,10,1,4)],pressure:[c('Force (N)',10,100,5,50),c('Area (cm²)',10,100,5,25)],lever:[c('Load (N)',10,100,5,40),c('Load arm (m)',.1,2,.1,.5)],reflection:[c('Incidence angle (°)',0,80,1,35)],ohm:[c('Voltage (V)',1,12,1,6),c('Resistance (Ω)',1,24,1,6)],series:[c('R1 (Ω)',1,20,1,4),c('R2 (Ω)',1,20,1,8)],energy:[c('Mass (kg)',1,10,1,2),c('Height (m)',0,10,.5,3)],heat:[c('Heat supplied (J)',100,10000,100,4200),c('Mass of water (kg)',.1,2,.1,.5)],waves:[c('Frequency (Hz)',.5,4,.5,1),c('Amplitude (m)',.1,1,.1,.5)],'pendulum-period':[c('Length (m)',.1,3,.1,1)],ph:[c('pH',0,14,.1,7)],mole:[c('Water mass (g)',0,180,1,18)],fraction:[c('Numerator',0,12,1,2),c('Denominator',1,12,1,3)],angles:[c('Angle (°)',0,180,1,45)],triangle:[c('Base (units)',1,10,1,6),c('Height (units)',1,10,1,4)],pythagoras:[c('Leg a',1,10,1,3),c('Leg b',1,10,1,4)],linear:[c('Slope',-3,3,.25,1),c('Intercept',-4,4,.5,0)],quadratic:[c('a (nonzero)',-2,2,.25,1),c('Vertex x',-3,3,.5,0)],derivative:[c('Tangent point x',-3,3,.25,1)],integral:[c('Right endpoint',1,4,.25,2),c('Rectangles',1,30,1,8)],probability:[],binary:[],logic:[c('Input A',0,1,1,0),c('Input B',0,1,1,1)],algorithm:[c('Target',1,9,1,5)]};
export type Result={read:string;values:number[];labels:string[];note:string;graph?:{points:[number,number][];second?:[number,number][];x:string;y:string};diagram?:'angle'|'triangle'|'fraction'|'wave'|'cart';};
const fmt=(n:number)=>Number(n.toFixed(3)).toString();
const graph=(fn:(x:number)=>number,min:number,max:number,x:string,y:string)=>({points:Array.from({length:101},(_,i)=>{const v=min+(max-min)*i/100;return [v,fn(v)] as [number,number]}),x,y});
export function calculate(id:string,a:number,b:number,t=0):Result{let read='',values:number[]=[],labels:string[]=[],note='',g:Result['graph'],diagram:Result['diagram'];switch(id){
 case 'food-chain':values=Array.from({length:4},(_,i)=>a*(b/100)**i);labels=['Producers','Primary consumers','Secondary consumers','Tertiary consumers'];read=`${fmt(values[3])} kJ reaches the fourth level`;note='Transfer efficiency varies in real ecosystems.';break;
 case 'inheritance':{const p=a/2,q=b/2;values=[p*q,p*(1-q)+(1-p)*q,(1-p)*(1-q)].map(x=>100*x);labels=['AA','Aa','aa'];read=`Dominant phenotype: ${fmt(values[0]+values[1])}%`;note='One gene, complete dominance, independent gamete transmission; probabilities, not guaranteed offspring counts.';break;}
 case 'speed':read=`Distance = ${fmt(a*b)} m`;g=graph(x=>a*x,0,b,'Time (s)','Distance (m)');note='Constant velocity along a straight path.';break;
 case 'force':read=`Acceleration = ${fmt(a/b)} m/s²`;g=graph(x=>x/b,0,50,'Net force (N)','Acceleration (m/s²)');note='Net force divided by constant mass.';break;
 case 'pressure':read=`Pressure = ${fmt(a/(b/10000))} Pa`;g=graph(x=>a/(x/10000),10,100,'Area (cm²)','Pressure (Pa)');note='Uniform perpendicular force over area.';break;
 case 'lever':read=`Load moment = ${fmt(a*b)} N·m; effort at a 1 m arm = ${fmt(a*b)} N`;values=[a*b,a*b];labels=['Load moment','Balancing effort moment'];note='Ideal lever in static equilibrium; ignore lever weight.';break;
 case 'reflection':read=`Incident angle ${a}° = reflected angle ${a}°`;diagram='angle';note='Both angles are measured from the surface normal.';break;
 case 'ohm':read=`Current = ${fmt(a/b)} A`;g=graph(x=>x/b,0,12,'Voltage (V)','Current (A)');note='Ideal ohmic resistor at constant temperature.';break;
 case 'series':values=[a+b,a*b/(a+b)];labels=['Series (Ω)','Parallel (Ω)'];read=`Series: ${fmt(values[0])} Ω · parallel: ${fmt(values[1])} Ω`;note='Ideal resistors; no real circuit construction is required.';break;
 case 'energy':read=`Potential energy = ${fmt(a*9.81*b)} J`;g=graph(x=>a*9.81*x,0,10,'Height (m)','Energy (J)');note='Near Earth’s surface, g = 9.81 m/s².';break;
 case 'heat':read=`Temperature rise = ${fmt(a/(4186*b))} °C`;g=graph(x=>x/(4186*b),0,10000,'Heat (J)','Temperature rise (°C)');note='Water’s specific heat approximated as 4186 J/(kg·K), no heat loss or phase change.';break;
 case 'waves':read=`Wavelength = ${fmt(4/a)} m (wave speed 4 m/s)`;g=graph(x=>b*Math.sin(2*Math.PI*(a*x/4-a*t)),0,8,'Position (m)','Displacement (m)');note='Ideal sinusoidal wave travelling at constant speed.';break;
 case 'pendulum-period':read=`Period = ${fmt(2*Math.PI*Math.sqrt(a/9.81))} s`;g=graph(x=>2*Math.PI*Math.sqrt(x/9.81),.1,3,'Length (m)','Period (s)');note='Small-angle approximation, negligible damping.';break;
 case 'ph':read=`[H⁺] ≈ ${(10**(-a)).toExponential(2)} mol/L · ${a<7?'acidic':a>7?'basic':'neutral at 25 °C'}`;values=[a,14-a];labels=['pH','14 − pH'];note='Ideal dilute aqueous solution; neutral pH depends on temperature.';break;
 case 'mole':read=`${fmt(a/18.015)} mol · ${(a/18.015*6.02214076e23).toExponential(3)} water molecules`;g=graph(x=>x/18.015,0,180,'Mass (g)','Amount (mol)');note='Water molar mass ≈18.015 g/mol.';break;
 case 'fraction':read=`${a}/${b} = ${a*2}/${b*2} = ${fmt(a/b)}`;diagram='fraction';note='Multiply numerator and denominator by the same nonzero number.';break;
 case 'angles':read=`${a}° · ${a===0?'zero':a<90?'acute':a===90?'right':a<180?'obtuse':'straight'} angle`;diagram='angle';note='The ray turns anticlockwise from the horizontal reference.';break;
 case 'triangle':read=`Area = ${fmt(a*b/2)} square units`;diagram='triangle';note='Area is half base times perpendicular height.';break;
 case 'pythagoras':read=`Hypotenuse = ${fmt(Math.hypot(a,b))}; ${a*a} + ${b*b} = ${a*a+b*b}`;diagram='triangle';note='For right triangles only.';break;
 case 'linear':read=`y = ${fmt(a)}x ${b>=0?'+':'−'} ${fmt(Math.abs(b))}`;g=graph(x=>a*x+b,-5,5,'x','y');note='Slope gives change in y per unit x.';break;
 case 'quadratic':read=a===0?'a = 0: this is a constant function':`y = ${fmt(a)}(x − ${fmt(b)})²`;g=graph(x=>a*(x-b)**2,-5,5,'x','y');note='Vertex is (h,0) for this family; a controls curvature.';break;
 case 'derivative':read=`At x = ${fmt(a)}, y = ${fmt(a*a)}, tangent slope = ${fmt(2*a)}`;g=graph(x=>x*x,-4,4,'x','y');g.second=[[-4,a*a+2*a*(-4-a)],[4,a*a+2*a*(4-a)]];note='Derivative of x² is 2x.';break;
 case 'integral':{const n=Math.round(b),dx=a/n;const approx=Array.from({length:n},(_,i)=>((i+.5)*dx)**2*dx).reduce((s,v)=>s+v,0);read=`Midpoint sum ${fmt(approx)} · exact ${fmt(a**3/3)}`;g=graph(x=>x*x,0,a,'x','y');note='Area below y=x² from 0 to the endpoint.';break;}
 case 'logic':values=[+(!!a&&!!b),+(!!a||!!b),+(!!a!==!!b)];labels=['AND','OR','XOR'];read=`A = ${a}, B = ${b}`;note='One means true, zero means false.';break;
 case 'algorithm':{const arr=[7,3,9,1,5,2];const i=Math.min(5,Math.max(0,Math.floor(t)));values=arr;labels=arr.map((_,j)=>String(j));const found=arr.slice(0,i+1).indexOf(a);read=found>=0?`Found at index ${found}`:i===5?'Not found':`Inspect index ${i}: ${arr[i]}`;note='Linear search checks successive elements; array is not sorted.';break;}
 case 'probability':case 'binary':note='Interactive controls below.';break;
 default:throw Error('Unknown simulation: '+id);
 }return {read,values,labels,note,graph:g,diagram};}
