import { TabScene } from "@/components/app/TabScene";
import { useRouter, type Href } from "expo-router";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenTitle } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { getMe } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

interface Entry {
  label: string;
  href: Href;
  sf: SFSymbol;
  android?: AndroidSymbol;
}

export default function MoreScreen() {
  const colors = useThemeColors();
  const pad = useTabInsets();
  const { data: me } = useLoad(getMe);

  const portal: Entry[] = [
    {
      label: "Fórum",
      href: "/forum",
      sf: "bubble.left.and.bubble.right",
      android: "forum",
    },
    { label: "LíderAI", href: "/lider-ai", sf: "sparkles" },
    { label: "Clima de Turma", href: "/clima", sf: "face.smiling" },
    { label: "Materiais", href: "/materiais", sf: "square.and.arrow.down" },
    {
      label: "Ao Vivo",
      href: "/ao-vivo",
      sf: "dot.radiowaves.left.and.right",
      android: "sensors",
    },
  ];
  if (me && !me.isAdmin)
    portal.push({
      label: "Meus resultados",
      href: "/resultados",
      sf: "chart.bar",
    });
  if (me?.isAdmin)
    portal.push({ label: "Denúncias", href: "/denuncias", sf: "flag" });

  const account: Entry[] = [
    { label: "Perfil", href: "/perfil", sf: "person.circle" },
    {
      label: "Usuários bloqueados",
      href: "/bloqueados",
      sf: "nosign",
      android: "block",
    },
  ];

  return (
    <TabScene name="mais">
      <ScrollView
        style={{ backgroundColor: colors.background }}
        // Set here, not left to the tab bar: iPhone then keeps the page clear of the status bar and the tab bar from the first frame.
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.margin, ...pad }}
      >
        <View style={readable}>
          <ScreenTitle>Mais</ScreenTitle>
          <Group entries={portal} />
          <Group entries={account} />
        </View>
      </ScrollView>
    </TabScene>
  );
}

function Group({ entries }: { entries: Entry[] }) {
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <View className="mt-group overflow-hidden rounded-card bg-card">
      {entries.map((entry, index) => (
        <View key={entry.label}>
          {index > 0 ? (
            <View className="ml-[50px] h-hairline bg-foreground/10" />
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(entry.href)}
            className="min-h-[52px] flex-row items-center gap-item px-inset active:bg-secondary"
          >
            <SymbolView
              {...symbolProps(
                entry.sf,
                entry.android ? { android: entry.android } : {},
              )}
              size={22}
              tintColor={colors.primary}
            />
            <Text className="flex-1 font-ubuntu text-[17px] text-foreground">
              {entry.label}
            </Text>
            <SymbolView
              {...symbolProps("chevron.right")}
              size={16}
              tintColor={colors.mutedForeground}
            />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
