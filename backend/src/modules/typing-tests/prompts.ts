import type { TypingTestType } from "@prisma/client";

export const durationOptions = [15, 30, 60, 120] as const;
export const wordCountOptions = [10, 25, 50, 100] as const;

const wordBank = [
  "practice", "steady", "hands", "build", "rhythm", "focus", "clear", "words", "typing", "skill",
  "grows", "with", "time", "careful", "work", "makes", "each", "movement", "easier", "today",
  "people", "learn", "new", "patterns", "every", "day", "small", "steps", "bring", "progress",
  "read", "the", "line", "and", "let", "your", "fingers", "return", "home", "between",
  "letters", "good", "accuracy", "supports", "speed", "when", "you", "stay", "relaxed", "and",
  "keep", "a", "comfortable", "pace", "simple", "goals", "help", "form", "strong", "habits",
  "listen", "to", "the", "keyboard", "notice", "what", "feels", "smooth", "correct", "mistakes",
  "then", "continue", "forward", "with", "confidence", "your", "attention", "can", "rest", "on",
  "the", "passage", "while", "familiar", "keys", "become", "part", "of", "a", "natural",
];

const prompts: Record<Exclude<TypingTestType, "WORD_COUNT" | "CUSTOM" | "ASSESSMENT" | "PRACTICE">, { id: string; text: string }> = {
  PARAGRAPH: {
    id: "paragraph-steady-hands-01",
    text: "A steady typing rhythm comes from relaxed hands, clear attention, and regular practice. Keep your eyes on the passage and let each finger return to its home position. Accuracy makes speed more dependable, so take a comfortable pace and correct small mistakes as you go. With time, familiar movements become easier and your confidence grows one careful sentence at a time. The goal is not to rush; it is to build a smooth skill you can use every day.",
  },
  QUOTE: {
    id: "quote-careful-practice-01",
    text: "Great things are done by a series of small things brought together.",
  },
  NUMBERS: {
    id: "numbers-practice-01",
    text: "2026 14 28 365 7 42 108 2500 19 64 315 808 12 90 144 1001 56 73 2048 31 5 900 18 120 256 49 72 6000 11 38 420",
  },
  PUNCTUATION: {
    id: "punctuation-practice-01",
    text: "Ready, set, type! Can you keep a steady pace? Use commas, periods, and apostrophes carefully; accuracy matters.",
  },
  MIXED: {
    id: "mixed-content-01",
    text: "On 24 December, the team shared 3 clear ideas: stay calm, check each detail, and keep moving. Is 2026 your year to build a useful skill?",
  },
};

export function createWordCountPrompt(wordCount: number) {
  const words = Array.from({ length: wordCount }, (_, index) => wordBank[index % wordBank.length]!);
  return { id: `word-count-${wordCount}`, text: words.join(" ") };
}

export function getPrompt(type: TypingTestType, wordCount?: number) {
  if (type === "WORD_COUNT") {
    if (!wordCount || !wordCountOptions.includes(wordCount as (typeof wordCountOptions)[number])) return null;
    return createWordCountPrompt(wordCount);
  }
  if (type === "CUSTOM" || type === "ASSESSMENT" || type === "PRACTICE") return null;
  return prompts[type];
}

export function promptResponse(type: TypingTestType, wordCount?: number) {
  const prompt = getPrompt(type, wordCount);
  if (!prompt) return null;
  return {
    id: prompt.id,
    type,
    text: prompt.text,
    durationOptions,
    wordCountOptions,
  };
}
