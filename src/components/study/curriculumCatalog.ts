export type SchoolSubject='Biology'|'Physics'|'Chemistry'|'Mathematics'|'Astrology'|'Computer Science'|'Circuits';
export type CurriculumResource={id:string;title:string;subject:SchoolSubject;grades:number[];type:'model'|'simulation';description:string;tags:string[]};
const r=(id:string,title:string,subject:SchoolSubject,lo:number,hi:number,type:CurriculumResource['type'],description:string,tags:string[]=[]):CurriculumResource=>({id,title,subject,grades:Array.from({length:hi-lo+1},(_,i)=>lo+i),type,description,tags:[title.toLowerCase(),...tags]});
export const curriculumResources:CurriculumResource[]=[
 r('animal-cell','Animal cell — labeled cutaway','Biology',7,11,'model','Identify nucleus, membrane and organelles.',['cell','organelles']),
 r('plant-cell','Plant cell — labeled cutaway','Biology',6,11,'model','Inspect cell wall, chloroplasts and vacuole.',['cell','photosynthesis']),
 r('dna','DNA double helix — labeled model','Biology',8,12,'model','Inspect bases and sugar-phosphate backbone.',['dna','genetics']),
 r('neuron','Neuron — labeled model','Biology',8,12,'model','Inspect dendrites, cell body and axon.',['neuron','nervous system']),
 r('nephron','Nephron — labeled model','Biology',9,11,'model','Inspect renal filtration and tubular regions.',['nephron','excretion']),
 r('mitosis','Mitosis — labeled stages','Biology',8,12,'model','Inspect the conceptual stages of cell division.',['mitosis','cell division']),
 r('flower','Flower — labeled anatomy','Biology',5,12,'model','Identify stigma, anther, ovary and petals.',['flower','pollination']),
 r('digestive','Human digestive system','Biology',5,11,'model','Follow the path from mouth to stomach and intestines.',['digestion','nutrition']),
 r('tooth','Tooth cross-section','Biology',5,10,'model','Inspect enamel, dentine, pulp and root.',['teeth','dental']),
 r('leaf','Leaf cross-section','Biology',6,12,'model','Inspect epidermis, mesophyll and vascular tissue.',['photosynthesis','leaf anatomy']),
 r('root','Root hair and absorption','Biology',6,11,'model','Explore root hair, epidermis and water uptake.',['root hair','plant transport']),
 r('stomata','Stomatal opening','Biology',7,11,'model','Change the opening between guard cells.',['transpiration','guard cells']),
 r('alveoli','Alveolus and capillary','Biology',7,11,'model','Explore the thin exchange surface and blood supply.',['respiration','gas exchange','lungs']),
 r('ear','Human ear — sound pathway','Biology',8,11,'model','Identify outer ear, eardrum, ossicles and cochlea.',['hearing','sound']),
 r('chromosome','Chromosome and DNA packaging','Biology',8,12,'model','Compare sister chromatids, centromere and DNA.',['chromosomes','genetics','cell division']),
 r('reflex','Reflex arc','Biology',9,12,'model','Trace receptor, sensory neuron, spinal cord and motor neuron.',['nervous system','reflex']),
 r('kidney-section','Kidney cross-section','Biology',7,11,'model','Identify cortex, medulla, pelvis and ureter.',['kidney','excretion']),
 r('food-chain','Food chain and energy transfer','Biology',5,12,'simulation','Compare energy available at trophic levels.',['ecosystem','food web','ecology']),
 r('inheritance','Monohybrid inheritance','Biology',10,12,'simulation','Explore a single gene with complete dominance.',['punnett square','mendel','genetics']),
 r('speed','Distance and time','Physics',5,10,'simulation','Change speed and time and inspect distance.',['motion','speed']),
 r('force','Force, mass and acceleration','Physics',8,11,'simulation','Explore Newton’s second law using a cart.',['newton','laws of motion']),
 r('pressure','Pressure and surface area','Physics',7,11,'simulation','Compare pressure under different contact areas.',['force','pressure']),
 r('lever','Lever and turning moment','Physics',5,10,'simulation','Balance moments about a pivot.',['simple machines','torque']),
 r('reflection','Reflection from a plane mirror','Physics',6,12,'simulation','Adjust the angle and compare incident and reflected rays.',['mirror','light']),
 r('ohm','Ohm’s law','Physics',8,12,'simulation','Adjust voltage and resistance in an ideal circuit.',['electricity','current','resistance']),
 r('series','Series and parallel resistance','Physics',9,12,'simulation','Compare equivalent resistances and currents.',['circuits','electricity']),
 r('energy','Gravitational potential energy','Physics',8,11,'simulation','Change mass and height to observe stored energy.',['work','energy','gravity']),
 r('heat','Heating and specific heat','Physics',7,11,'simulation','Compare temperature changes for an ideal insulated sample.',['heat','thermal physics']),
 r('waves','Travelling transverse wave','Physics',7,12,'simulation','Adjust frequency and amplitude of a travelling wave.',['sound','wave','wavelength']),
 r('pendulum-period','Pendulum period','Physics',7,11,'simulation','Compare period with length under small-angle conditions.',['oscillation','pendulum']),
 r('atom-shell','Atomic shell model','Chemistry',8,10,'model','Inspect a simplified neutral sodium atom with 2, 8, 1 electrons.',['atomic structure','atom','electron']),
 r('states','States of matter','Chemistry',5,9,'model','Compare ordered solids, dense liquids and dispersed gases.',['particles','solid','liquid','gas']),
 r('solution','Dissolving in water','Chemistry',6,10,'model','Inspect dispersed solute particles in a solvent.',['mixture','solution','solubility']),
 r('ph','Acid–base pH scale','Chemistry',7,12,'simulation','Explore ideal pH and hydrogen ion concentration.',['acid','base','pH']),
 r('mole','Mole concept','Chemistry',9,12,'simulation','Convert mass to moles and particle count for water.',['molar mass','stoichiometry']),
 r('fraction','Equivalent fractions','Mathematics',5,8,'simulation','Adjust numerator and denominator using partitioned bars.',['fractions','ratio']),
 r('angles','Angles and protractor','Mathematics',5,9,'simulation','Move a ray and read its angle.',['geometry','angle']),
 r('triangle','Triangle area','Mathematics',5,10,'simulation','Change base and perpendicular height.',['mensuration','area']),
 r('pythagoras','Pythagorean theorem','Mathematics',7,10,'simulation','Compare squares on the sides of a right triangle.',['right triangle','hypotenuse']),
 r('linear','Linear function','Mathematics',7,12,'simulation','Change gradient and intercept.',['coordinate geometry','linear equation']),
 r('quadratic','Quadratic function','Mathematics',9,12,'simulation','Inspect the vertex and changes in a parabola.',['polynomial','quadratic equation']),
 r('probability','Probability of a die','Mathematics',6,12,'simulation','Roll a virtual fair die and compare experimental probabilities.',['chance','statistics']),
 r('derivative','Derivative of x squared','Mathematics',11,12,'simulation','Move the tangent point and inspect its gradient.',['calculus','differentiation']),
 r('integral','Area under a curve','Mathematics',11,12,'simulation','Adjust rectangles and compare the Riemann sum with the exact integral.',['integration','calculus']),
 r('box-volume','Rectangular prism volume','Mathematics',5,10,'model','Count unit cubes in a rectangular solid.',['volume','cuboid','mensuration']),
 r('soil','Soil profile','Astrology',5,10,'model','Inspect topsoil, subsoil, weathered rock and bedrock.',['geography','soil','rocks']),
 r('contour','Topographic contours','Astrology',6,12,'model','Connect contour spacing with slope.',['map','contour','relief']),
 r('rain-shadow','Orographic rain and rain shadow','Astrology',6,12,'model','Follow rising moist air and descending dry air.',['rainfall','climate','geography']),
 r('tides','Tidal bulges','Astrology',6,12,'model','Explore a simplified Earth–Moon tidal configuration.',['tides','moon','ocean']),
 r('day-night','Earth rotation and daylight','Astrology',5,9,'model','Rotate Earth relative to sunlight and compare local day and night.',['earth rotation','day night']),
 r('binary','Binary place values','Computer Science',5,12,'simulation','Toggle bits to convert an unsigned binary number to decimal.',['binary','number systems']),
 r('logic','Truth table explorer','Computer Science',7,12,'simulation','Switch inputs to compare AND, OR and XOR.',['logic gates','boolean']),
 r('algorithm','Linear search steps','Computer Science',6,12,'simulation','Step through a small array until the target is found.',['searching','algorithm'])
];
export const curriculumByValue=(value:string)=>curriculumResources.find(r=>'curriculum:'+r.id===value);
export const gradeFor=(value:string,subject:SchoolSubject):number[]=>{
 const newItem=curriculumByValue(value);if(newItem)return newItem.grades;
 const q=value.toLowerCase();let lo=6,hi=12;
 if(subject==='Biology'){lo=/heart|liver|kidney|brain|eye|lung|flower/.test(q)?5:/dna|mitosis|neuron|nephron/.test(q)?9:8;}
 if(subject==='Physics'){lo=/rc-|double-slit|standing-wave|capacitor|induction|dipole|junction|generator/.test(q)?11:/snell|spring|boyle/.test(q)?9:7;}
 if(subject==='Chemistry'){lo=/water|carbon dioxide|oxygen|hydrogen|salt/.test(q)?6:9;}
 if(subject==='Mathematics'){lo=/geometric|cube/.test(q)?5:/vector|tangent|3d coordinates/.test(q)?11:9;}
 if(subject==='Astrology'){lo=5;}
 if(subject==='Computer Science'){lo=/stack|queue|tree|linked|cpu|memory|network|graph/.test(q)?9:6;}
 if(subject==='Circuits'){lo=6;}
 return Array.from({length:hi-lo+1},(_,i)=>lo+i);
};
