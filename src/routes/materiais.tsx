import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MaterialsPage from "@/pages/MaterialsPage";

export const Route = createFileRoute("/materiais")({
  component: () => (
    <ProtectedRoute>
      <MaterialsPage />
    </ProtectedRoute>
  ),
});
