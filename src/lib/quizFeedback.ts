
import {playSound} from "@/lib/soundEffects";
import {stopSpeaking} from "@/components/voice/VoiceButton";

export function gradeQuiz(correct:boolean):boolean{
  // Give assessment feedback priority over lesson narration.
  stopSpeaking();

  playSound(correct?"quizCorrect":"quizWrong");

  return correct;
}
