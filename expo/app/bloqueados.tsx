import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/app/Avatar";
import { RowDivider } from "@/components/app/NoticeRow";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listBlockedUsers, unblockUser } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function BlockedScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, setData, error, load } = useLoad(listBlockedUsers);

  function unblock(id: string) {
    const before = data;
    setData((current) => (current ? { users: current.users.filter((user) => user.id !== id) } : current));
    unblockUser({ userId: id }).catch(() => {
      setData(before);
      toast.show({ message: "Não foi possível desbloquear agora." });
    });
  }

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      data={data?.users ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={readable} className="min-h-[60px] flex-row items-center gap-item py-stack">
          <Avatar name={item.name} url={item.avatarUrl} size={40} />
          <Text numberOfLines={1} className="flex-1 font-ubuntu text-[17px] text-foreground">
            {item.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Desbloquear ${item.name}`}
            onPress={() => unblock(item.id)}
            className="min-h-[44px] justify-center rounded-full bg-primary/15 px-inset active:opacity-70"
          >
            <Text className="font-ubuntu-medium text-[15px] text-primary">Desbloquear</Text>
          </Pressable>
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View style={readable}>
          <RowDivider />
        </View>
      )}
      ListEmptyComponent={
        <View style={readable}>
          {data ? (
            <EmptyNote>
              Você não bloqueou ninguém. Para bloquear alguém, toque nos três pontos ao lado de uma publicação dessa pessoa.
            </EmptyNote>
          ) : error ? (
            <LoadFailed error={error} what="a lista" onRetry={() => void load()} />
          ) : (
            <ListSkeleton rows={2} label="Carregando a lista" />
          )}
        </View>
      }
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
    />
  );
}
