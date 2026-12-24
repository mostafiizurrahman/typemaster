export type Guest = {
  id: string;
  createdAt: string;
  expiresAt: string;
};

export type LessonCriteria = {
  minimumAccuracy: number;
  minimumNetWpm: number;
  minimumCorrectCharacters: number;
};

export type LessonContent = {
  course: { id: string; title: string };
  stage: { id: string; title: string; order: number };
  id: string;
  stageId: string;
  order: number;
  title: string;
  description: string;
  learningObjectives: string[];
  instructions: string;
  targetKeys: string[];
  recommendedFingers: string[];
  estimatedMinutes: number;
  completionCriteria: LessonCriteria;
  sections: {
    Learn: { instructions: string; objectives: string[] };
    Practice: { instructions: string; text: string };
    Check: { instructions: string; assessmentText: string };
  };
  unlocked: boolean;
  progress: { status: "LOCKED" | "IN_PROGRESS" | "COMPLETED"; attempts: number; bestAccuracy: number | null; bestNetWpm: number | null; completedAt: string | null };
};

export type LessonSummary = {
  id: string;
  order: number;
  title: string;
  description: string;
  estimatedMinutes: number;
  unlocked: boolean;
  status: "LOCKED" | "IN_PROGRESS" | "COMPLETED";
  attempts: number;
  bestAccuracy: number | null;
  bestNetWpm: number | null;
  completedAt: string | null;
};

export type LearningStage = {
  id: string;
  order: number;
  title: string;
  description: string;
  unlocked: boolean;
  completed: boolean;
  completedLessons: number;
  totalLessons: number;
  lessons: LessonSummary[];
};

export type Course = { id: string; title: string; description: string; stages: LearningStage[] };

type ApiEnvelope<T> = { data: T };

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const apiBase = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "The TypeMaster API could not be reached.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ?? "The request could not be completed.",
    );
  }
  return payload as T;
}

export async function getGuest(): Promise<Guest> {
  const result = await request<ApiEnvelope<Guest>>("/api/v1/guest/me");
  return result.data;
}

export async function createGuest(): Promise<Guest> {
  const result = await request<ApiEnvelope<Guest>>("/api/v1/guest", { method: "POST", body: "{}" });
  return result.data;
}

export async function getHealth() {
  return request<ApiEnvelope<{ status: string; database: string; timestamp: string }>>("/api/v1/health");
}

export type TestContentType = "QUOTE" | "PARAGRAPH" | "CUSTOM" | "NUMBERS" | "PUNCTUATION" | "MIXED" | "WORD_COUNT";
export type TypingTestPrompt = { id: string; type: TestContentType; text: string; durationOptions: number[]; wordCountOptions: number[] };

export async function getTypingTestPrompt(type: TestContentType = "PARAGRAPH", wordCount?: number): Promise<TypingTestPrompt> {
  const query = new URLSearchParams({ type });
  if (wordCount) query.set("wordCount", String(wordCount));
  const result = await request<ApiEnvelope<TypingTestPrompt>>(`/api/v1/typing-tests/prompt?${query.toString()}`);
  return result.data;
}

export async function getCourses(): Promise<Course[]> {
  const result = await request<ApiEnvelope<Course[]>>("/api/v1/courses");
  return result.data;
}

export async function getLesson(lessonId: string): Promise<LessonContent> {
  const result = await request<ApiEnvelope<LessonContent>>(`/api/v1/lessons/${encodeURIComponent(lessonId)}`);
  return result.data;
}

export async function startLesson(lessonId: string) {
  const result = await request<ApiEnvelope<{ lessonId: string; status: string; startedAt: string }>>(`/api/v1/lessons/${encodeURIComponent(lessonId)}/start`, { method: "POST", body: "{}" });
  return result.data;
}

export type TypingTestSubmission = {
  clientResultId: string;
  mode: "timed" | "word-count" | "assessment" | "practice";
  testType?: TestContentType | "ASSESSMENT" | "PRACTICE";
  lessonId?: string;
  promptId?: string;
  practiceSessionId?: string;
  customText?: string;
  targetText?: string;
  durationSeconds?: number;
  wordCount?: number;
  endReason: "complete" | "timeout";
  elapsedMs: number;
  inputEvents: Array<{ kind: "character" | "backspace"; character?: string; elapsedMs: number }>;
};

export type SavedTypingResult = {
  id: string;
  mode: "TIMED" | "WORD_COUNT" | "ASSESSMENT" | "PRACTICE";
  testType: "QUOTE" | "PARAGRAPH" | "CUSTOM" | "NUMBERS" | "PUNCTUATION" | "MIXED" | "WORD_COUNT" | "ASSESSMENT" | "PRACTICE";
  wordCount: number | null;
  durationSeconds: number | null;
  targetLength: number;
  totalTypedCharacters: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  uncorrectedErrors: number;
  elapsedMs: number;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  createdAt: string;
  samples: Array<{ second: number; wpm: number }>;
  bigramTimings: Array<{ previousKey: string; currentKey: string; intervalMs: number; isCorrect?: boolean }>;
  keyPerformance?: Array<{ key: string; correctCount: number; incorrectCount: number }>;
  personalBest?: { previous: { id: string; netWpm: number; accuracy: number; grossWpm: number } | null; isNewBest: boolean; netWpmDifference: number | null };
};

export async function submitTypingResult(result: TypingTestSubmission): Promise<SavedTypingResult> {
  const {
    clientResultId,
    mode,
    testType,
    lessonId,
    promptId,
    practiceSessionId,
    customText,
    targetText,
    durationSeconds,
    wordCount,
    endReason,
    elapsedMs,
    inputEvents,
  } = result;
  const response = await request<ApiEnvelope<SavedTypingResult>>("/api/v1/typing-tests", {
    method: "POST",
    body: JSON.stringify({ clientResultId, mode, testType, lessonId, promptId, practiceSessionId, customText, targetText, durationSeconds, wordCount, endReason, elapsedMs, inputEvents }),
  });
  return response.data;
}

export type TypingHistoryItem = Omit<SavedTypingResult, "samples" | "bigramTimings" | "keyPerformance" | "personalBest"> & { _count: { samples: number; bigramTimings: number } };
export type TypingHistoryPage = { items: TypingHistoryItem[]; nextCursor: string | null };

export async function getTypingHistory(limit = 25, cursor?: string): Promise<TypingHistoryPage> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  const response = await request<ApiEnvelope<TypingHistoryPage>>(`/api/v1/typing-tests/history?${query.toString()}`);
  return response.data;
}

export async function getTypingResult(resultId: string): Promise<SavedTypingResult> {
  const response = await request<ApiEnvelope<SavedTypingResult>>(`/api/v1/typing-tests/${encodeURIComponent(resultId)}`);
  return response.data;
}

export type KeyInsight = { key: string; correctCount: number; incorrectCount: number; attempts: number; accuracy: number };
export type BigramInsight = { previousKey: string; currentKey: string; count: number; knownCount: number; averageIntervalMs: number; accuracy: number; incorrectCount: number };
export type TypingAnalysis = {
  resultCount: number;
  weakKeys: KeyInsight[];
  repeatedErrors: KeyInsight[];
  slowBigrams: BigramInsight[];
  lowAccuracyBigrams: BigramInsight[];
  weakPunctuation: KeyInsight[];
  weakNumbers: KeyInsight[];
};

export async function getTypingAnalysis(): Promise<TypingAnalysis> {
  const response = await request<ApiEnvelope<TypingAnalysis>>("/api/v1/typing-tests/analysis");
  return response.data;
}

export type PracticeStage = "KEYS" | "COMBINATIONS" | "WORDS" | "SENTENCES" | "ASSESSMENT" | "CUSTOM";
export type PracticeRecommendations = {
  stages: Array<{ id: Exclude<PracticeStage, "CUSTOM">; order: number; title: string; unlocked: boolean; completed: boolean; rationale: string }>;
  customPracticeAvailable: boolean;
  analysis: TypingAnalysis;
};
export type PracticeSessionData = { id: string; stage: PracticeStage; targetText: string; targetLength: number; createdAt: string };

export async function getPracticeRecommendations(): Promise<PracticeRecommendations> {
  const response = await request<ApiEnvelope<PracticeRecommendations>>("/api/v1/practice/recommendations");
  return response.data;
}

export async function createPracticeSession(stage: PracticeStage, customText?: string): Promise<PracticeSessionData> {
  const response = await request<ApiEnvelope<PracticeSessionData>>("/api/v1/practice/sessions", {
    method: "POST",
    body: JSON.stringify({ stage, ...(customText ? { customText } : {}) }),
  });
  return response.data;
}

export type PracticeSessionSummary = { id: string; stage: PracticeStage; createdAt: string; completedAt: string | null; result: { id: string; netWpm: number; accuracy: number; elapsedMs: number; createdAt: string } | null };

export async function getPracticeSessions(): Promise<PracticeSessionSummary[]> {
  const response = await request<ApiEnvelope<PracticeSessionSummary[]>>("/api/v1/practice/sessions");
  return response.data;
}

export type LessonCompletion = {
  kind: "completed";
  passed: boolean;
  criteria: LessonCriteria;
  result: { accuracy: number; netWpm: number; correctKeystrokes: number };
  progress: { status: "IN_PROGRESS" | "COMPLETED"; attempts: number; bestAccuracy: number; bestNetWpm: number; completedAt: string | null };
};

export async function completeLesson(lessonId: string, typingTestResultId: string): Promise<LessonCompletion> {
  const response = await request<ApiEnvelope<LessonCompletion>>(`/api/v1/lessons/${encodeURIComponent(lessonId)}/complete`, {
    method: "POST",
    body: JSON.stringify({ typingTestResultId }),
  });
  return response.data;
}
