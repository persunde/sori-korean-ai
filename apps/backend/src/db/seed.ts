import { db } from "./index";
import { vocabulary, grammarPoints } from "./schema";

const vocabSeed = [
  // Level 1 - Absolute beginner
  { level: 1, korean: "안녕하세요", english: "Hello", romanization: "annyeonghaseyo", partOfSpeech: "other" as const, exampleSentence: "안녕하세요! 처음 뵙겠습니다." },
  { level: 1, korean: "감사합니다", english: "Thank you", romanization: "gamsahamnida", partOfSpeech: "other" as const, exampleSentence: "도와주셔서 감사합니다." },
  { level: 1, korean: "네", english: "Yes", romanization: "ne", partOfSpeech: "adverb" as const, exampleSentence: "네, 알겠습니다." },
  { level: 1, korean: "아니요", english: "No", romanization: "aniyo", partOfSpeech: "adverb" as const, exampleSentence: "아니요, 괜찮아요." },
  { level: 1, korean: "물", english: "Water", romanization: "mul", partOfSpeech: "noun" as const, exampleSentence: "물 한 잔 주세요." },
  { level: 1, korean: "밥", english: "Rice / Meal", romanization: "bap", partOfSpeech: "noun" as const, exampleSentence: "밥 먹었어요?" },
  { level: 1, korean: "사람", english: "Person", romanization: "saram", partOfSpeech: "noun" as const, exampleSentence: "저 사람은 누구예요?" },
  { level: 1, korean: "집", english: "House / Home", romanization: "jip", partOfSpeech: "noun" as const, exampleSentence: "집에 가요." },
  { level: 1, korean: "먹다", english: "To eat", romanization: "meokda", partOfSpeech: "verb" as const, exampleSentence: "밥을 먹어요." },
  { level: 1, korean: "가다", english: "To go", romanization: "gada", partOfSpeech: "verb" as const, exampleSentence: "학교에 가요." },
  // Level 2 - Elementary
  { level: 2, korean: "주말", english: "Weekend", romanization: "jumal", partOfSpeech: "noun" as const, exampleSentence: "주말에 뭐 해요?" },
  { level: 2, korean: "날씨", english: "Weather", romanization: "nalsi", partOfSpeech: "noun" as const, exampleSentence: "오늘 날씨가 좋아요." },
  { level: 2, korean: "좋아하다", english: "To like", romanization: "joahada", partOfSpeech: "verb" as const, exampleSentence: "한국 음식을 좋아해요." },
  { level: 2, korean: "배우다", english: "To learn", romanization: "baeuda", partOfSpeech: "verb" as const, exampleSentence: "한국어를 배우고 있어요." },
  { level: 2, korean: "재미있다", english: "To be interesting / fun", romanization: "jaemiitda", partOfSpeech: "adjective" as const, exampleSentence: "한국어는 재미있어요." },
  // Level 3 - Intermediate
  { level: 3, korean: "경험", english: "Experience", romanization: "gyeongheom", partOfSpeech: "noun" as const, exampleSentence: "다양한 경험이 중요해요." },
  { level: 3, korean: "이해하다", english: "To understand", romanization: "ihaehada", partOfSpeech: "verb" as const, exampleSentence: "그 개념을 이해했어요." },
  { level: 3, korean: "설명하다", english: "To explain", romanization: "seolmyeonghada", partOfSpeech: "verb" as const, exampleSentence: "자세히 설명해 주세요." },
  // Level 4 - Upper-Intermediate
  { level: 4, korean: "분위기", english: "Atmosphere / Mood", romanization: "bunwigi", partOfSpeech: "noun" as const, exampleSentence: "분위기가 어색했어요." },
  { level: 4, korean: "그러나", english: "However / But", romanization: "geureona", partOfSpeech: "adverb" as const, exampleSentence: "열심히 했어요. 그러나 실패했어요." },
  // Level 5 - Advanced
  { level: 5, korean: "논의하다", english: "To discuss", romanization: "nonuihada", partOfSpeech: "verb" as const, exampleSentence: "이 문제를 심도 있게 논의했어요." },
  { level: 5, korean: "주장하다", english: "To argue / claim", romanization: "jujanghada", partOfSpeech: "verb" as const, exampleSentence: "자신의 의견을 주장했어요." },
  // Level 6 - Near-Native
  { level: 6, korean: "뉘앙스", english: "Nuance", romanization: "nuianseu", partOfSpeech: "noun" as const, exampleSentence: "그 말의 뉘앙스를 파악해야 해요." },
  { level: 6, korean: "함축하다", english: "To imply", romanization: "hamchukhada", partOfSpeech: "verb" as const, exampleSentence: "그 문장은 많은 것을 함축하고 있어요." },
];

const grammarSeed = [
  // Level 1
  {
    level: 1,
    title: "이다 / 아니다 (To be / Not to be)",
    explanation: "Used to say what something is or isn't. Attach 이다 after a noun ending in a consonant, 다 after a vowel.",
    pattern: "[noun]이에요 / [noun]예요",
    examples: ["저는 학생이에요. (I am a student.)", "이것은 책이에요. (This is a book.)", "저는 선생님이 아니에요. (I am not a teacher.)"],
  },
  {
    level: 1,
    title: "은/는 (Topic marker)",
    explanation: "Marks the topic of the sentence. 은 after a consonant, 는 after a vowel.",
    pattern: "[topic]은/는 [comment]",
    examples: ["저는 한국어를 배워요. (I am learning Korean.)", "날씨는 맑아요. (The weather is clear.)"],
  },
  {
    level: 1,
    title: "을/를 (Object marker)",
    explanation: "Marks the direct object of a verb. 을 after a consonant, 를 after a vowel.",
    pattern: "[object]을/를 [verb]",
    examples: ["밥을 먹어요. (I eat rice.)", "음악을 들어요. (I listen to music.)"],
  },
  // Level 2
  {
    level: 2,
    title: "고 싶다 (Want to)",
    explanation: "Expresses a desire to do something. Attach 고 싶다 to the verb stem.",
    pattern: "[verb stem]고 싶다",
    examples: ["한국에 가고 싶어요. (I want to go to Korea.)", "커피를 마시고 싶어요. (I want to drink coffee.)"],
  },
  {
    level: 2,
    title: "아/어서 (Because / So)",
    explanation: "Connects two clauses where the first is the reason for the second.",
    pattern: "[verb stem]아서/어서 [result]",
    examples: ["피곤해서 일찍 잤어요. (I was tired, so I went to bed early.)", "배가 고파서 밥을 먹었어요. (I was hungry so I ate.)"],
  },
  // Level 3
  {
    level: 3,
    title: "-(으)ㄹ 것 같다 (It seems like / I think)",
    explanation: "Used to express a conjecture or supposition about a situation.",
    pattern: "[verb stem](으)ㄹ 것 같다",
    examples: ["비가 올 것 같아요. (It seems like it will rain.)", "그 사람이 늦을 것 같아요. (I think that person will be late.)"],
  },
  {
    level: 3,
    title: "-는 동안 (While / During)",
    explanation: "Expresses that two actions happen simultaneously.",
    pattern: "[verb stem]는 동안",
    examples: ["음악을 듣는 동안 공부했어요. (I studied while listening to music.)", "기다리는 동안 책을 읽었어요. (I read a book while waiting.)"],
  },
  // Level 4
  {
    level: 4,
    title: "-(으)ㄹ수록 (The more... the more...)",
    explanation: "Expresses that as one thing increases, another thing also increases or changes proportionally.",
    pattern: "[verb stem](으)ㄹ수록",
    examples: ["공부할수록 더 알고 싶어요. (The more I study, the more I want to know.)", "시간이 지날수록 그리워요. (The more time passes, the more I miss it.)"],
  },
  // Level 5
  {
    level: 5,
    title: "-에 불과하다 (To be nothing more than / merely)",
    explanation: "A formal expression indicating that something is only a small amount or degree.",
    pattern: "[noun]에 불과하다",
    examples: ["그것은 시작에 불과해요. (That is nothing more than the beginning.)", "이건 추측에 불과합니다. (This is merely a guess.)"],
  },
  // Level 6
  {
    level: 6,
    title: "-치고 (For / Considering)",
    explanation: "A colloquial expression meaning 'for' or 'considering that someone is X', often with a contrast or unexpected result.",
    pattern: "[noun]치고",
    examples: ["학생치고 정말 잘 하네요. (Considering you're a student, you're really good.)", "초보자치고 대단한데요. (For a beginner, that's impressive.)"],
  },
];

async function seed() {
  console.log("Seeding vocabulary...");
  await db.insert(vocabulary).values(vocabSeed).onConflictDoNothing();

  console.log("Seeding grammar points...");
  await db.insert(grammarPoints).values(grammarSeed).onConflictDoNothing();

  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
