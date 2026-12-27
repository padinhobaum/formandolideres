import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionSheet } from "@/components/app/ActionSheet";
import { RowDivider } from "@/components/app/NoticeRow";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteLiderAiConversation, listLiderAiConversations, type ListLiderAiConversationsOutput } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Conversation = ListLiderAiConversationsOutput["conversations"][number];

/** The person's saved LíderAI conversations: tap one to continue it, or delete it. */
export default function LiderAiHistoryScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { data, setData, error, load, refreshing, refresh } = useLoad(listLiderAiConversations);
  const [deleting, setDeleting] = useState<Conversation | null>(null);

  function remove(conversation: Conversation) {
    const before = data;
    setData((current) =>
      current ? { conversations: current.conversations.filter((item) => item.id !== conversation.id) } : current,
    );
    deleteLiderAiConversation({ id: conversation.id }).catch(() => {
      setData(before);
      toast.show({ message: "Não foi possível apagar a conversa agora." });
    });
  }

  return (
    <>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        data={data?.conversations ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
        renderItem={({ item }) => (
          <View style={readable} className="min-h-[60px] flex-row items-center gap-stack">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir a conversa ${item.title}`}
              onPress={() => router.dismissTo({ pathname: "/lider-ai", params: { conversa: item.id } })}
              className="min-h-[60px] flex-1 justify-center py-stack active:opacity-60"
            >
              <Text numberOfLines={2} className="font-ubuntu text-[17px] leading-[22px] text-foreground">
                {item.title}
              </Text>
              <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">{timeAgo(item.lastMessageAt)}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Apagar a conversa ${item.title}`}
              onPress={() => setDeleting(item)}
              className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
            >
              <SymbolView {...symbolProps("trash")} size={20} tintColor={colors.mutedForeground} />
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
              <EmptyNote>Suas conversas com o LíderAI aparecem aqui depois da primeira pergunta.</EmptyNote>
            ) : error ? (
              <LoadFailed error={error} what="o histórico" onRetry={() => void load()} />
            ) : (
              <ListSkeleton rows={3} label="Carregando o histórico" />
            )}
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
      />
      <ActionSheet
        title={deleting ? `Apagar "${deleting.title}"? Não é possível desfazer.` : null}
        actions={[
          {
            label: "Apagar conversa",
            destructive: true,
            onPress: () => {
              if (deleting) remove(deleting);
            },
          },
        ]}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
