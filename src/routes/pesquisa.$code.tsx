import { createFileRoute } from "@tanstack/react-router";
import PublicSurveyPage from "@/pages/PublicSurveyPage";

export const Route = createFileRoute("/pesquisa/$code")({
  component: PublicSurveyPage,
});
