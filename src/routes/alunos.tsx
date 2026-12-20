import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/alunos")({
  beforeLoad: () => {
    throw redirect({ to: "/forum", replace: true });
  },
});
