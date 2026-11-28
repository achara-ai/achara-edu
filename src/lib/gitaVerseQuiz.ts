
import library from "@/data/gitaComplete.json";

type Verse={
  id:string;
  number:number;
  text:string;
  roman:string;
};

export type VerseQuiz={
  question:string;
  options:string[];
  correct:number;
  explanation:string;
};

function words(text:string):string[]{
  return (text.match(
    /[\u0904-\u0939\u093c-\u094d\u0950-\u0963]+/g
  )||([] as string[])).filter(word=>word.length>=3);
}

const vocabulary=Array.from(new Set(
  library.flatMap(chapter=>
    chapter.verses.flatMap(verse=>words(verse.text))
  )
));

export function makeVerseQuiz(verse:Verse):VerseQuiz{

  if(verse.id==="1.1"){
    return {
      question:
        "Who asks Sanjaya about the events at Kurukshetra?",
      options:["Arjuna","Dhritarashtra","Krishna"],
      correct:1,
      explanation:
        "Dhritarashtra asks Sanjaya what happened when the two groups assembled at Kurukshetra."
    };
  }

  if(verse.id==="1.2"){
    return {
      question:
        "After seeing the Pandava army arranged for battle, whom does Duryodhana approach?",
      options:["His teacher","Sanjaya","Dhritarashtra"],
      correct:0,
      explanation:
        "Duryodhana approaches his teacher after observing the assembled Pandava army."
    };
  }

  const number=Number(verse.id.replace(".",""));
  const tokens=words(verse.text);

  const correctWord=tokens[
    number%Math.max(1,tokens.length)
  ];

  if(!correctWord){
    return {
      question:"Which chapter contains this verse?",
      options:[
        String((Number(verse.id.split(".")[0])%18)+1),
        verse.id.split(".")[0],
        "19"
      ],
      correct:1,
      explanation:"The chapter number is the first part of the verse reference."
    };
  }

  const distractors:string[]=[];

  const originalWords=new Set(tokens);

  for(let i=0;i<vocabulary.length;i++){

    const candidate=vocabulary[
      (number*17+i)%vocabulary.length
    ];

    if(!originalWords.has(candidate)&&
      !distractors.includes(candidate)){
      distractors.push(candidate);
    }

    if(distractors.length===2)break;
  }

  const options=[...distractors];

  const correct=number%3;

  options.splice(correct,0,correctWord);

  const masked=verse.text.replace(
    correctWord,"________"
  );

  return {
    question:
      "Complete the missing Sanskrit word:\n\n"+masked,
    options,
    correct,
    explanation:
      "The missing word is "+correctWord+
      ". Compare it with the original shloka."
  };
}
