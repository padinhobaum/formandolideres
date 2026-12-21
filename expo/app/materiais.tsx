import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RowDivider } from "@/components/app/NoticeRow";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listMaterials } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { openExternal } from "@/lib/open";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function MaterialsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, error, load, refreshing, refresh } = useLoad(listMaterials);

  async function open(url: string | null) {
    if (!url || !(await openExternal(url))) toast.show({ message: "Não foi possível abrir este material agora." });
  }

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      data={data?.materials ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Abrir ${item.title}`}
          onPress={() => void open(item.url)}
          style={readable}
          className="min-h-[60px] flex-row items-center gap-item py-stack active:opacity-70"
        >
          <SymbolView {...symbolProps("doc.text")} size={24} tintColor={colors.primary} />
          <View className="flex-1">
            <Text numberOfLines={2} className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">
              {item.title}
            </Text>
            <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
              {item.category} · {timeAgo(item.createdAt)}
            </Text>
          </View>
          <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
        </Pressable>
      )}
      ItemSeparatorComponent={() => (
        <View style={readable}>
          <RowDivider />
        </View>
      )}
      ListEmptyComponent={
        <View style={readable}>
          {data ? (
            <EmptyNote>Os materiais que a coordenação compartilhar aparecem aqui.</EmptyNote>
          ) : error ? (
            <LoadFailed error={error} what="os Materiais" onRetry={() => void load()} />
          ) : (
            <ListSkeleton label="Carregando os Materiais" />
          )}
        </View>
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />}
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
    />
  );
}
