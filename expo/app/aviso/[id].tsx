import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { Composer } from "@/components/app/Composer";
import { Post, usePostActions } from "@/components/app/Post";
import { RichText } from "@/components/app/RichText";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createNoticeComment, deleteNoticeComment, getNotice, relayNotice, type GetNoticeOutput } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { openInApp } from "@/lib/open";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type NoticeComment = GetNoticeOutput["comments"][number];

/** Top-level comments in order, each followed by its answers. */
function threaded(comments: NoticeComment[]): NoticeComment[] {
  const ids = new Set(comments.map((comment) => comment.id));
  const roots = comments.filter((comment) => !comment.parentId || !ids.has(comment.parentId));
  return roots.flatMap((root) => [root, ...comments.filter((comment) => comment.parentId === root.id)]);
}

export default function NoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const toast = useToast();
  const { data: notice, setData, error, load } = useLoad(() => getNotice({ id }));
  const actions = usePostActions(() => void load());
  const [replyTo, setReplyTo] = useState<NoticeComment | null>(null);
  const [relaying, setRelaying] = useState(false);

  async function relay() {
    if (relaying) return;
    setRelaying(true);
    try {
      const result = await relayNotice({ id });
      setData((current) => (current ? { ...current, relayed: true, relayCount: result.relayCount } : current));
      success();
    } catch {
      toast.show({ message: "Não foi possível registrar agora. Tente de novo." });
    } finally {
      setRelaying(false);
    }
  }

  async function send(text: string) {
    const parentId = replyTo ? (replyTo.parentId ?? replyTo.id) : undefined;
    const comment = await createNoticeComment(parentId ? { id, content: text, parentId } : { id, content: text });
    setData((current) => (current ? { ...current, comments: [...current.comments, comment] } : current));
    setReplyTo(null);
  }

  const header = notice ? (
    <View style={readable} className="pb-stack">
      {notice.imageUrl ? (
        <Image
          source={{ uri: notice.imageUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 14, marginBottom: space.inset }}
        />
      ) : null}
      <Text className="font-ubuntu-medium text-[13px] text-primary">{notice.isArticle ? "Artigo" : "Aviso"}</Text>
      <Text accessibilityRole="header" className="mt-inline font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
        {notice.title}
      </Text>
      <Text className="mb-inset mt-stack font-ubuntu text-[15px] text-muted-foreground">
        {notice.authorName} · {timeAgo(notice.createdAt)}
      </Text>
      <RichText content={notice.content} />

      {notice.buttons.map((button) => (
        <Pressable
          key={`${button.label}-${button.url}`}
          accessibilityRole="link"
          onPress={() => void openInApp(button.url)}
          className="mt-item min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
        >
          <Text className="font-ubuntu-medium text-[17px] text-primary">{button.label}</Text>
        </Pressable>
      ))}

      {notice.requiresRelay ? (
        <View className="mt-group rounded-card bg-card p-inset">
          <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">
            {notice.relayed ? "Você confirmou que repassou este aviso à turma." : "Este aviso deve ser repassado à sua turma."}
          </Text>
          <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
            {notice.relayCount === 1 ? "1 líder já confirmou." : `${notice.relayCount} líderes já confirmaram.`}
          </Text>
          {notice.relayed ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: relaying }}
              onPress={() => void relay()}
              className="mt-item min-h-[48px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
            >
              {relaying ? <ActivityIndicator color={colors.brandForeground} /> : null}
              <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Confirmar que repassei</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <Text accessibilityRole="header" className="mt-group font-ubuntu-medium text-[17px] text-foreground">
        Comentários
      </Text>
    </View>
  ) : (
    <View style={readable}>
      {error ? <LoadFailed error={error} what="o aviso" onRetry={() => void load()} /> : <ListSkeleton label="Carregando o aviso" />}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}
    >
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={notice ? threaded(notice.comments) : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={readable}>
            <Post
              author={item.author}
              createdAt={item.createdAt}
              content={item.content}
              indent={Boolean(item.parentId)}
              onMore={() =>
                actions.open({
                  kind: "notice_comment",
                  id: item.id,
                  author: item.author,
                  mine: item.mine,
                  onDelete: () => deleteNoticeComment({ id: item.id }),
                })
              }
              footer={
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setReplyTo(item)}
                  className="min-h-[44px] justify-center self-start active:opacity-60"
                >
                  <Text className="font-ubuntu-medium text-[13px] text-primary">Responder</Text>
                </Pressable>
              }
            />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          notice ? (
            <View style={readable}>
              <EmptyNote>Ninguém comentou ainda. Escreva o primeiro comentário abaixo.</EmptyNote>
            </View>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }}
      />
      {notice ? (
        <Composer
          placeholder="Escreva um comentário"
          limit={2000}
          replyingTo={replyTo?.author.name ?? null}
          onCancelReply={() => setReplyTo(null)}
          onSend={send}
        />
      ) : null}
      {actions.element}
    </KeyboardAvoidingView>
  );
}
