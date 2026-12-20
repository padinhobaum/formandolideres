import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import NoticesPage from "@/pages/NoticesPage";

export const Route = createFileRoute("/mural")({
  component: () => (
    <ProtectedRoute>
      <NoticesPage />
    </ProtectedRoute>
  ),
});
