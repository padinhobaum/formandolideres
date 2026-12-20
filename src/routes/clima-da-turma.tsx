import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LeaderSimplePage from "@/pages/LeaderSimplePage";

export const Route = createFileRoute("/clima-da-turma")({
  component: () => (
    <ProtectedRoute>
      <LeaderSimplePage />
    </ProtectedRoute>
  ),
});
