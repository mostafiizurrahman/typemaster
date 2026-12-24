import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { HomePage } from "@/pages/HomePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

function AppRoutes() {
  return <BrowserRouter><Routes><Route element={<AppShell />}>
    <Route index element={<HomePage />} />
    <Route path="dashboard" element={<DashboardPage />} />
    <Route path="learn" element={<PlaceholderPage title="Learn by doing." eyebrow="Learning academy" description="Build your touch typing foundation through short, guided lessons. We’ll begin with keyboard familiarity, then add new keys as your hands grow more comfortable." next="Learn" to="/dashboard" />} />
    <Route path="test" element={<PlaceholderPage title="See where you are." eyebrow="Typing tests" description="A focused place to check in on your typing. Timed tests and result history will arrive in a later phase." next="Learn" to="/learn" />} />
    <Route path="practice" element={<PlaceholderPage title="Make it a habit." eyebrow="Practice studio" description="Pick up a little practice whenever you have a few minutes. Smart drills and games will be added in a later phase." next="Learn" to="/learn" />} />
    <Route path="progress" element={<PlaceholderPage title="Notice your progress." eyebrow="Your progress" description="A steady record of your lessons, practice, and typing milestones will live here. Complete your first learning steps to get started." next="Learn" to="/learn" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes></BrowserRouter>;
}

export default function App() {
  return <MotionConfig reducedMotion="user"><QueryClientProvider client={queryClient}><AppRoutes /></QueryClientProvider></MotionConfig>;
}
