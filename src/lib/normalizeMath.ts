// Preserve code and prose; normalize common model escaping only in math delimiters.
export function normalizeMath(text:string):string {
 return text.split(/(```[\s\S]*?```|`[^`\n]+`)/g).map((part,i)=>i%2?part:part
 .replace(/\\+\$/g,'$')
 .replace(/\\{2,}(?=[()[\]])/g,'\\')
 .replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([^\n]*?\\\)|\\\[[\s\S]*?\\\])/g,m=>m.replace(/\\{2,}(?=[a-zA-Z])/g,'\\'))
 .replace(/\\{2,}(?=(?:alpha|beta|gamma|theta|pi|sqrt|frac|sin|cos|tan|times|cdot|Delta)\b)/g,'\\')).join('');
}
