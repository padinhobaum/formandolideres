import { createFileRoute } from "@tanstack/react-router";
import PoliticaPrivacidadePage from "@/pages/PoliticaPrivacidadePage";

export const Route = createFileRoute("/politica-de-privacidade")({
  component: PoliticaPrivacidadePage,
});
