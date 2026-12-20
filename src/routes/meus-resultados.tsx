import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LeaderDashboardPage from "@/pages/LeaderDashboardPage";

export const Route = createFileRoute("/meus-resultados")({
  component: () => (
    <ProtectedRoute>
      <LeaderDashboardPage />
    </ProtectedRoute>
  ),
});
