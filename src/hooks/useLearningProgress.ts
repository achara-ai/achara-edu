import {useCallback,useEffect,useState} from "react";
import {toast} from "sonner";
import {changeEvent,readLearning,saveLearning,type LearningState} from "@/lib/learningProgress";
export function useLearningProgress(owner:string){
 const [state,setState]=useState(()=>readLearning(owner));
 useEffect(()=>{const update=()=>setState(readLearning(owner));update();window.addEventListener(changeEvent,update);window.addEventListener("storage",update);return()=>{window.removeEventListener(changeEvent,update);window.removeEventListener("storage",update)}},[owner]);
 const update=useCallback((fn:(s:LearningState)=>LearningState)=>{try{const next=fn(readLearning(owner));saveLearning(owner,next);setState(next);return true}catch(e){toast.error(e instanceof Error?e.message:"Unable to save on this device.");return false}},[owner]);
 return [state,update] as const;
}
