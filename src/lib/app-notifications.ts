// Screens of the phone app a notification written by the coordination can open. "" opens the home screen.
export const APP_NOTIFICATION_PATHS = ["", "/mural", "/clima", "/ao-vivo", "/videoaulas", "/forum", "/materiais", "/resultados"] as const;
export type AppNotificationPath = (typeof APP_NOTIFICATION_PATHS)[number];

export const APP_NOTIFICATION_DESTINATIONS: { path: AppNotificationPath; label: string }[] = [
  { path: "", label: "Tela inicial" },
  { path: "/mural", label: "Mural" },
  { path: "/clima", label: "Clima de Turma" },
  { path: "/ao-vivo", label: "Ao Vivo" },
  { path: "/videoaulas", label: "Videoaulas" },
  { path: "/forum", label: "Fórum" },
  { path: "/materiais", label: "Materiais" },
  { path: "/resultados", label: "Resultados" },
];
