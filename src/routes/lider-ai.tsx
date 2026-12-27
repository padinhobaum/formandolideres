import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LiderAIPage from "@/pages/LiderAIPage";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/lider-ai")({
  // `c` is the saved conversation on screen, so a reload or a shared tab reopens it.
  validateSearch: (search: Record<string, unknown>): { c?: string } => {
    const c = search["c"];
    return typeof c === "string" && UUID.test(c) ? { c } : {};
  },
  component: () => (
    <ProtectedRoute>
      <LiderAIPage />
    </ProtectedRoute>
  ),
});
