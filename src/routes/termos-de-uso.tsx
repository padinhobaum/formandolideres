import { createFileRoute } from "@tanstack/react-router";
import TermosUsoPage from "@/pages/TermosUsoPage";

export const Route = createFileRoute("/termos-de-uso")({
  component: TermosUsoPage,
});
