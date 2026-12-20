import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/trilhas")({
  beforeLoad: () => {
    throw redirect({ to: "/videoaulas", replace: true });
  },
});
