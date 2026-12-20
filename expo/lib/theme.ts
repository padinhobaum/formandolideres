import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Idea: the class leader's rosette — one blue, plain Ubuntu lettering, things settle into place.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f7f9fb",
    foreground: "#153047",
    card: "#ffffff",
    cardForeground: "#153047",
    primary: "#004f82",
    primaryForeground: "#ffffff",
    secondary: "#e6ecf2",
    secondaryForeground: "#153047",
    muted: "#e6ecf2",
    mutedForeground: "#56687a",
    destructive: "#be1e2d",
    destructiveForeground: "#ffffff",
    border: "#dee5ec",
    input: "#e6ecf2",
    brand: "#004f82",
    brandForeground: "#ffffff",
  },
  dark: {
    background: "#07192a",
    foreground: "#f0f6fb",
    card: "#0f2a42",
    cardForeground: "#f0f6fb",
    primary: "#7ab8eb",
    primaryForeground: "#04243c",
    secondary: "#183652",
    secondaryForeground: "#f0f6fb",
    muted: "#183652",
    mutedForeground: "#9eb4c9",
    destructive: "#ff6b6b",
    destructiveForeground: "#2b060a",
    border: "#22405c",
    input: "#183652",
    brand: "#004f82",
    brandForeground: "#ffffff",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
