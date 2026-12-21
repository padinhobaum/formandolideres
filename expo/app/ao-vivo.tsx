import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getLive } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { openInApp } from "@/lib/open";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function LiveScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, error, load, refreshing, refresh } = useLoad(getLive);
  const stream = data?.stream;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />}
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
    >
      <View style={readable}>
        {stream ? (
          <>
            <View className="self-start rounded-full bg-destructive px-item py-inline">
              <Text className="font-ubuntu-bold text-[13px] text-destructive-foreground">AO VIVO</Text>
            </View>
            <Text accessibilityRole="header" className="mt-item font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
              {stream.title}
            </Text>
            {stream.description ? (
              <Text className="mt-stack font-ubuntu text-[17px] leading-[26px] text-foreground">{stream.description}</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                openInApp(stream.url).then((opened) => {
                  if (!opened) toast.show({ message: "Não foi possível abrir a transmissão agora." });
                });
              }}
              className="mt-group min-h-[52px] items-center justify-center rounded-control bg-brand px-inset active:opacity-80"
            >
              <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Assistir à transmissão</Text>
            </Pressable>
          </>
        ) : data ? (
          <>
            <Text accessibilityRole="header" className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
              Nenhuma transmissão agora
            </Text>
            <Text className="mt-stack font-ubuntu text-[17px] leading-[24px] text-muted-foreground">
              Quando a coordenação iniciar uma transmissão, ela aparece aqui e no Início. Puxe para atualizar.
            </Text>
          </>
        ) : error ? (
          <LoadFailed error={error} what="o Ao Vivo" onRetry={() => void load()} />
        ) : (
          <ListSkeleton rows={2} label="Carregando o Ao Vivo" />
        )}
      </View>
    </ScrollView>
  );
}
