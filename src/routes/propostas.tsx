import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import ProposalsPage from "@/pages/ProposalsPage";

export const Route = createFileRoute("/propostas")({
  component: () => (
    <ProtectedRoute>
      <ProposalsPage />
    </ProtectedRoute>
  ),
});
