import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import TemporaryRedirectPage from "@/pages/TemporaryRedirectPage";

export const Route = createFileRoute("/perfil-desativado")({
  component: () => (
    <ProtectedRoute>
      <TemporaryRedirectPage />
    </ProtectedRoute>
  ),
});
