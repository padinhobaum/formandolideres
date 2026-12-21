import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
}

// The app's main sections, in the portal's menu order. Both tab layouts map over this list.
export const tabs: AppTab[] = [
  { name: "index", title: "Início", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "mural", title: "Mural", sf: { default: "megaphone", selected: "megaphone.fill" }, md: "campaign" },
  {
    name: "forum",
    title: "Fórum",
    sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" },
    md: "forum",
  },
  { name: "videoaulas", title: "Aulas", sf: { default: "graduationcap", selected: "graduationcap.fill" }, md: "school" },
  { name: "mais", title: "Mais", sf: { default: "square.grid.2x2", selected: "square.grid.2x2.fill" }, md: "grid_view" },
];
