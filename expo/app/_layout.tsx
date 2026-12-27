// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
// Before any screen asks the website for data.
import "../lib/api-guard";
import { Ubuntu_400Regular, Ubuntu_500Medium, Ubuntu_700Bold, useFonts } from "@expo-google-fonts/ubuntu";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useLayoutEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LaunchLogo } from "../components/app/LaunchLogo";
import { PushBridge } from "../components/app/PushBridge";
import { LovableApiGate } from "../components/lovable-api-gate";
import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { restoreAppearance } from "../lib/appearance";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, useAppColorScheme, useThemeColors } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

// A screen that fails to draw shows this instead of closing the app.
export { AppError as ErrorBoundary } from "../components/app/AppError";

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const colors = useThemeColors();
  const entranceReady = useEntranceReady();
  const [fontsLoaded, fontsError] = useFonts({ Ubuntu_400Regular, Ubuntu_500Medium, Ubuntu_700Bold });

  useLayoutEffect(() => {
    // Native applies app.json's userInterfaceStyle itself; on web nothing reads it, so seed NativeWind's store.
    if (Platform.OS !== "web") return;
    colorScheme.set(userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle);
  }, []);

  useLayoutEffect(() => {
    // Declared after the seed above, so the appearance picked in the profile wins over it.
    void restoreAppearance();
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady) return null;
  // If the font files fail to load the app still opens, in the system face.
  if (!fontsLoaded && !fontsError) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationThemes[scheme]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <PushBridge />
                <StatusBar style="auto" />
                <LovableApiGate>
                  <ExpandHost>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        headerShadowVisible: false,
                        headerBackTitle: "Voltar",
                        headerTitleStyle: { fontFamily: "Ubuntu_500Medium" },
                        headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
                        contentStyle: { backgroundColor: colors.background },
                        ...platformStackOptions,
                      }}
                    >
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen name="entrar" options={{ animation: "none" }} />
                      <Stack.Screen name="clima" options={{ headerShown: true, title: "Clima de Turma" }} />
                      <Stack.Screen name="clima-relatorio" options={{ headerShown: true, title: "Relatório" }} />
                      <Stack.Screen name="aviso/[id]" options={{ headerShown: true, title: "" }} />
                      <Stack.Screen name="forum" options={{ headerShown: true, title: "Fórum" }} />
                      <Stack.Screen name="topico/[id]" options={{ headerShown: true, title: "Tópico" }} />
                      <Stack.Screen name="novo-topico" options={{ headerShown: true, title: "Novo tópico" }} />
                      <Stack.Screen name="aula/[id]" options={{ headerShown: true, title: "Aula" }} />
                      <Stack.Screen name="lider-ai" options={{ headerShown: true, title: "LíderAI" }} />
                      <Stack.Screen name="lider-ai-historico" options={{ headerShown: true, title: "Histórico" }} />
                      <Stack.Screen name="materiais" options={{ headerShown: true, title: "Materiais" }} />
                      <Stack.Screen name="ao-vivo" options={{ headerShown: true, title: "Ao Vivo" }} />
                      <Stack.Screen name="resultados" options={{ headerShown: true, title: "Meus resultados" }} />
                      <Stack.Screen name="bloqueados" options={{ headerShown: true, title: "Usuários bloqueados" }} />
                      <Stack.Screen name="denuncias" options={{ headerShown: true, title: "Denúncias" }} />
                      <Stack.Screen name="perfil" options={{ headerShown: true, title: "Perfil" }} />
                      <Stack.Screen name="excluir-conta" options={{ headerShown: true, title: "Excluir conta" }} />
                      <Stack.Screen name="senha" options={{ headerShown: true, title: "Alterar senha" }} />
                    </Stack>
                  </ExpandHost>
                </LovableApiGate>
                <ToastHost />
                <LaunchLogo />
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
