import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { HomePage } from "@/pages/HomePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";

const LearningPage = lazy(() => import("@/features/learning/LearningPage").then((module) => ({ default: module.LearningPage })));
const StageLessonsPage = lazy(() => import("@/features/learning/LearningPage").then((module) => ({ default: module.StageLessonsPage })));
const LessonPage = lazy(() => import("@/features/learning/LessonPage").then((module) => ({ default: module.LessonPage })));
const TestPage = lazy(() => import("@/features/typing/TestPage").then((module) => ({ default: module.TestPage })));
const TypingResultPage = lazy(() => import("@/features/typing/TypingResultPage").then((module) => ({ default: module.TypingResultPage })));
const TypingHistoryPage = lazy(() => import("@/features/typing/TypingHistoryPage").then((module) => ({ default: module.TypingHistoryPage })));
const PracticePage = lazy(() => import("@/features/practice/PracticePage").then((module) => ({ default: module.PracticePage })));

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

function AppRoutes() {
  return <BrowserRouter><Suspense fallback={<div className="mx-auto max-w-5xl px-5 py-12 text-sm font-semibold text-muted sm:px-8" role="status">Opening your learning space…</div>}><Routes><Route element={<AppShell />}>
    <Route index element={<HomePage />} />
    <Route path="dashboard" element={<DashboardPage />} />
    <Route path="learn" element={<LearningPage />} />
    <Route path="learn/stage/:stageId" element={<StageLessonsPage />} />
    <Route path="learn/lesson/:lessonId" element={<LessonPage />} />
    <Route path="test" element={<TestPage />} />
    <Route path="test/history" element={<TypingHistoryPage />} />
    <Route path="test/results/:resultId" element={<TypingResultPage />} />
    <Route path="practice" element={<PracticePage />} />
    <Route path="progress" element={<PlaceholderPage title="Notice your progress." eyebrow="Your progress" description="A steady record of your lessons, practice, and typing milestones will live here. Complete your first learning steps to get started." next="Learn" to="/learn" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes></Suspense></BrowserRouter>;
}

export default function App() {
  return <MotionConfig reducedMotion="user"><QueryClientProvider client={queryClient}><AppRoutes /></QueryClientProvider></MotionConfig>;
}
