import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { Avatar } from "@/components/app/Avatar";
import { Composer } from "@/components/app/Composer";
import { Post, usePostActions } from "@/components/app/Post";
import { RichText } from "@/components/app/RichText";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import {
  createForumReply,
  deleteForumReply,
  deleteForumTopic,
  getForumTopic,
  toggleReplyLike,
  voteForumPoll,
  type GetForumTopicOutput,
} from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type ForumReply = GetForumTopicOutput["replies"][number];

function threaded(replies: ForumReply[]): ForumReply[] {
  const ids = new Set(replies.map((reply) => reply.id));
  const roots = replies.filter((reply) => !reply.parentId || !ids.has(reply.parentId));
  return roots.flatMap((root) => [root, ...replies.filter((reply) => reply.parentId === root.id)]);
}

export default function TopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const { data: topic, setData, error, load } = useLoad(() => getForumTopic({ id }));
  const actions = usePostActions(() => void load());
  const [replyTo, setReplyTo] = useState<ForumReply | null>(null);

  async function send(text: string) {
    const parentReplyId = replyTo ? (replyTo.parentId ?? replyTo.id) : undefined;
    const reply = await createForumReply(parentReplyId ? { id, content: text, parentReplyId } : { id, content: text });
    setData((current) =>
      current ? { ...current, replies: [...current.replies, reply], replyCount: current.replyCount + 1 } : current,
    );
    setReplyTo(null);
  }

  function like(reply: ForumReply) {
    tick();
    const flip = (liked: boolean) =>
      setData((current) =>
        current
          ? {
              ...current,
              replies: current.replies.map((item) =>
                item.id === reply.id ? { ...item, liked, likeCount: item.likeCount + (liked ? 1 : -1) } : item,
              ),
            }
          : current,
      );
    // Shown at once; put back if the server refuses.
    flip(!reply.liked);
    toggleReplyLike({ id: reply.id }).catch(() => flip(reply.liked));
  }

  function vote(optionId: string) {
    tick();
    voteForumPoll({ id, optionId })
      .then(() => load())
      .catch(() => undefined);
  }

  const totalVotes = topic?.poll.reduce((sum, option) => sum + option.votes, 0) ?? 0;

  const header = topic ? (
    <View style={readable} className="pb-stack">
      <View className="flex-row items-center gap-item">
        <Avatar name={topic.author.name} url={topic.author.avatarUrl} size={40} />
        <View className="flex-1">
          <Text numberOfLines={1} className="font-ubuntu-medium text-[15px] text-foreground">
            {topic.author.name}
            {topic.author.isAdmin ? " · Coordenação" : ""}
          </Text>
          <Text className="font-ubuntu text-[13px] text-muted-foreground">{timeAgo(topic.createdAt)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mais ações para este tópico"
          onPress={() =>
            actions.open({
              kind: "forum_topic",
              id: topic.id,
              author: topic.author,
              mine: topic.mine,
              onDelete: () => deleteForumTopic({ id: topic.id }).then(() => router.back()),
            })
          }
          className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
        >
          <SymbolView {...symbolProps("ellipsis")} size={22} tintColor={colors.mutedForeground} />
        </Pressable>
      </View>
      <Text accessibilityRole="header" className="mb-item mt-inset font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
        {topic.title}
      </Text>
      <RichText content={topic.content} />
      {topic.imageUrl ? (
        <Image
          source={{ uri: topic.imageUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 14, marginTop: space.item }}
        />
      ) : null}

      {topic.poll.length > 0 ? (
        <View className="mt-inset gap-stack">
          {topic.poll.map((option) => (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: option.voted }}
              accessibilityLabel={`${option.label}, ${option.votes} votos`}
              onPress={() => vote(option.id)}
              className={`min-h-[48px] flex-row items-center gap-item rounded-control border-2 px-inset active:opacity-70 ${option.voted ? "border-primary bg-card" : "border-transparent bg-secondary"}`}
            >
              <Text className="flex-1 font-ubuntu text-[17px] text-foreground">{option.label}</Text>
              <Text className="font-ubuntu-medium text-[15px] text-muted-foreground">
                {totalVotes > 0 ? `${Math.round((option.votes / totalVotes) * 100)}%` : "0%"}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Text accessibilityRole="header" className="mt-group font-ubuntu-medium text-[17px] text-foreground">
        {topic.replies.length === 1 ? "1 resposta" : `${topic.replies.length} respostas`}
      </Text>
    </View>
  ) : (
    <View style={readable}>
      {error ? <LoadFailed error={error} what="o tópico" onRetry={() => void load()} /> : <ListSkeleton label="Carregando o tópico" />}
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
        data={topic ? threaded(topic.replies) : []}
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
                  kind: "forum_reply",
                  id: item.id,
                  author: item.author,
                  mine: item.mine,
                  onDelete: () => deleteForumReply({ id: item.id }),
                })
              }
              footer={
                <View className="flex-row items-center gap-inset">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.liked }}
                    accessibilityLabel={`Curtir, ${item.likeCount} curtidas`}
                    onPress={() => like(item)}
                    className="min-h-[44px] flex-row items-center gap-inline active:opacity-60"
                  >
                    <SymbolView
                      // Remounted on change: the filled glyph comes from another font file, loaded when the view mounts.
                      key={item.liked ? "liked" : "not-liked"}
                      {...symbolProps(item.liked ? "heart.fill" : "heart")}
                      size={18}
                      tintColor={item.liked ? colors.destructive : colors.mutedForeground}
                    />
                    <Text className="font-ubuntu text-[13px] text-muted-foreground">{item.likeCount}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setReplyTo(item)}
                    className="min-h-[44px] justify-center active:opacity-60"
                  >
                    <Text className="font-ubuntu-medium text-[13px] text-primary">Responder</Text>
                  </Pressable>
                </View>
              }
            />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          topic ? (
            <View style={readable}>
              <EmptyNote>Ninguém respondeu ainda. Escreva a primeira resposta abaixo.</EmptyNote>
            </View>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }}
      />
      {topic ? (
        <Composer
          placeholder="Escreva uma resposta"
          limit={3000}
          replyingTo={replyTo?.author.name ?? null}
          onCancelReply={() => setReplyTo(null)}
          onSend={send}
        />
      ) : null}
      {actions.element}
    </KeyboardAvoidingView>
  );
}
