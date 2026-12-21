import { SymbolView } from "expo-symbols";
import { type ReactNode, useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { blockUser, reportContent, unblockUser } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

import { ActionSheet, type SheetAction } from "./ActionSheet";
import { Avatar } from "./Avatar";

export interface PostAuthor {
  id: string | null;
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

type ReportKind = "forum_topic" | "forum_reply" | "notice_comment";

/**
 * The actions every post or comment by someone else carries: report it to the coordination and block its author.
 * The author's own posts get Excluir instead. `onChanged` re-reads the screen after a block or a delete.
 */
export function usePostActions(onChanged: () => void) {
  const toast = useToast();
  const [sheet, setSheet] = useState<{ title: string; actions: SheetAction[] } | null>(null);

  function open(post: { kind: ReportKind; id: string; author: PostAuthor; mine: boolean; onDelete?: () => Promise<unknown> }) {
    const actions: SheetAction[] = [];
    if (post.mine && post.onDelete) {
      const remove = post.onDelete;
      actions.push({
        label: "Excluir",
        destructive: true,
        onPress: () => {
          remove()
            .then(onChanged)
            .catch(() => toast.show({ message: "Não foi possível excluir agora." }));
        },
      });
    }
    if (!post.mine) {
      actions.push({
        label: "Denunciar à coordenação",
        onPress: () => {
          reportContent({ kind: post.kind, targetId: post.id })
            .then(() => toast.show({ message: "Denúncia enviada à coordenação." }))
            .catch(() => toast.show({ message: "Não foi possível enviar a denúncia agora." }));
        },
      });
      const authorId = post.author.id;
      if (authorId) {
        actions.push({
          label: `Bloquear ${post.author.name}`,
          destructive: true,
          onPress: () => {
            blockUser({ userId: authorId })
              .then(() => {
                onChanged();
                toast.show({
                  message: `Você não verá mais publicações de ${post.author.name}.`,
                  action: {
                    label: "Desfazer",
                    onPress: () => {
                      unblockUser({ userId: authorId })
                        .then(onChanged)
                        .catch(() => undefined);
                    },
                  },
                });
              })
              .catch(() => toast.show({ message: "Não foi possível bloquear agora." }));
          },
        });
      }
    }
    setSheet({ title: `Publicação de ${post.author.name}`, actions });
  }

  const element = <ActionSheet title={sheet?.title ?? null} actions={sheet?.actions ?? []} onClose={() => setSheet(null)} />;
  return { open, element };
}

/** One post, reply or comment: who wrote it, when, the text, and the "more" button that opens its actions. */
export function Post({
  author,
  createdAt,
  content,
  indent = false,
  onMore,
  footer,
}: {
  author: PostAuthor;
  createdAt: string;
  content: string;
  indent?: boolean;
  onMore: () => void;
  footer?: ReactNode;
}) {
  const colors = useThemeColors();
  return (
    <View className="flex-row gap-item py-item" style={indent ? { paddingLeft: 48 } : undefined}>
      <Avatar name={author.name} url={author.avatarUrl} size={indent ? 28 : 36} />
      <View className="flex-1">
        <View className="flex-row items-center gap-stack">
          <Text numberOfLines={1} className="shrink font-ubuntu-medium text-[15px] leading-[21px] text-foreground">
            {author.name}
          </Text>
          {author.isAdmin ? (
            <View className="rounded-full bg-primary/15 px-stack py-[2px]">
              <Text className="font-ubuntu-medium text-[11px] text-primary">Coordenação</Text>
            </View>
          ) : null}
          <Text className="flex-1 font-ubuntu text-[13px] text-muted-foreground">{timeAgo(createdAt)}</Text>
        </View>
        <Text selectable className="mt-inline font-ubuntu text-[15px] leading-[22px] text-foreground">
          {content}
        </Text>
        {footer}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Mais ações para a publicação de ${author.name}`}
        onPress={onMore}
        className="min-h-[44px] min-w-[44px] items-center justify-start pt-inline active:opacity-60"
      >
        <SymbolView {...symbolProps("ellipsis")} size={20} tintColor={colors.mutedForeground} />
      </Pressable>
    </View>
  );
}
