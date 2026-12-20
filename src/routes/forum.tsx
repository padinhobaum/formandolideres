import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import ForumPage from "@/pages/ForumPage";

export const Route = createFileRoute("/forum")({
  component: () => (
    <ProtectedRoute>
      <ForumPage />
    </ProtectedRoute>
  ),
});
