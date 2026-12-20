import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LivePage from "@/pages/LivePage";

export const Route = createFileRoute("/ao-vivo")({
  component: () => (
    <ProtectedRoute>
      <LivePage />
    </ProtectedRoute>
  ),
});
