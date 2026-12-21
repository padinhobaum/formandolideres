import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionSheet } from "@/components/app/ActionSheet";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listReports, resolveReport, type ListReportsOutput } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Report = ListReportsOutput["reports"][number];

const KINDS: Record<string, string> = {
  forum_topic: "Tópico do Fórum",
  forum_reply: "Resposta do Fórum",
  notice_comment: "Comentário em aviso",
};

export default function ReportsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, setData, error, load, refreshing, refresh } = useLoad(listReports);
  const [removing, setRemoving] = useState<Report | null>(null);

  function resolve(report: Report, removeContent: boolean) {
    const before = data;
    setData((current) => (current ? { reports: current.reports.filter((item) => item.id !== report.id) } : current));
    resolveReport({ id: report.id, removeContent })
      .then(() => toast.show({ message: removeContent ? "Publicação removida." : "Denúncia encerrada." }))
      .catch(() => {
        setData(before);
        toast.show({ message: "Não foi possível concluir agora. Tente de novo." });
      });
  }

  return (
    <>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        data={data?.reports ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={readable} className="rounded-card bg-card p-inset">
            <Text className="font-ubuntu text-[13px] text-muted-foreground">
              {KINDS[item.kind] ?? "Publicação"} · {timeAgo(item.createdAt)}
            </Text>
            <Text className="mt-inline font-ubuntu-medium text-[17px] leading-[22px] text-foreground">
              {item.authorName ?? "Autor desconhecido"}
            </Text>
            <Text className="mt-inline font-ubuntu text-[15px] leading-[22px] text-foreground">“{item.excerpt ?? ""}”</Text>
            <View className="mt-item flex-row gap-stack">
              <Pressable
                accessibilityRole="button"
                onPress={() => resolve(item, false)}
                className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-primary/15 px-item active:opacity-70"
              >
                <Text className="font-ubuntu-medium text-[15px] text-primary">Manter publicação</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRemoving(item)}
                className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-destructive/15 px-item active:opacity-70"
              >
                <Text className="font-ubuntu-medium text-[15px] text-destructive">Remover</Text>
              </Pressable>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.item }} />}
        ListEmptyComponent={
          <View style={readable}>
            {data ? (
              <EmptyNote>Nenhuma denúncia em aberto. As publicações denunciadas pelos líderes aparecem aqui.</EmptyNote>
            ) : error ? (
              <LoadFailed error={error} what="as denúncias" onRetry={() => void load()} />
            ) : (
              <ListSkeleton rows={2} label="Carregando as denúncias" />
            )}
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
      />
      <ActionSheet
        title={removing ? "Remover esta publicação para todos? Não é possível desfazer." : null}
        actions={[
          {
            label: "Remover publicação",
            destructive: true,
            onPress: () => {
              if (removing) resolve(removing, true);
            },
          },
        ]}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
