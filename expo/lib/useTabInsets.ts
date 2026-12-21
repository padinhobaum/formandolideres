import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { space } from "./theme";

/**
 * Padding for the scroll content of a tab screen. iPhone's tab bar insets the content itself; Android needs the
 * status bar's height; Quick view also needs room for its floating bar.
 */
export function useTabInsets(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return { paddingTop: space.inset, paddingBottom: space.group };
  return {
    paddingTop: insets.top + space.inset,
    paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group,
  };
}
