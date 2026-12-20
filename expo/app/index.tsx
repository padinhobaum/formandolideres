import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const PLATFORM_URL = "https://app.formandolideres.org";

export default function OpeningScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-brand px-margin"
      style={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.margin }}
    >
      <StatusBar style="light" />
      <View className="flex-1 justify-center" style={readable}>
        <Image
          source={require("../assets/logo-white.png")}
          contentFit="contain"
          accessibilityLabel="Formando Líderes"
          style={{ width: "100%", aspectRatio: 1920 / 592 }}
        />
        <Text className="mt-group font-ubuntu text-[22px] leading-[30px] text-brand-foreground">
          O espaço dos Líderes de Sala, agora também no celular.
        </Text>
      </View>

      <View className="gap-group" style={readable}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void WebBrowser.openBrowserAsync(PLATFORM_URL)}
          className="min-h-[52px] items-center justify-center rounded-control bg-brand-foreground px-inset active:opacity-80"
        >
          <Text className="font-ubuntu-medium text-[17px] text-brand">Acessar a plataforma</Text>
        </Pressable>
        <Image
          source={require("../assets/born-to-lead-white.png")}
          contentFit="contain"
          accessibilityLabel="Born to Lead"
          style={{ height: 18, width: "100%" }}
        />
      </View>
    </View>
  );
}
