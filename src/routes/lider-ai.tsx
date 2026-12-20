import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LiderAIPage from "@/pages/LiderAIPage";

export const Route = createFileRoute("/lider-ai")({
  component: () => (
    <ProtectedRoute>
      <LiderAIPage />
    </ProtectedRoute>
  ),
});
