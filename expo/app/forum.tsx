import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/app/Avatar";
import { RowDivider } from "@/components/app/NoticeRow";
import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { listForumTopics, type ListForumTopicsOutput } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Topic = ListForumTopicsOutput["topics"][number];

export default function ForumScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const { data, setData, error, load, refreshing, refresh } = useLoad(() =>
    listForumTopics(categoryId ? { categoryId } : {}),
  );

  function choose(next: string | null) {
    if (next === categoryId) return;
    tick();
    setCategoryId(next);
    setData((current) =>
      current ? { ...current, topics: [], nextBefore: null } : current,
    );
    // The filter is read by the next load, after this render.
    setTimeout(() => void load(), 0);
  }

  async function more() {
    if (!data?.nextBefore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await listForumTopics({
        before: data.nextBefore,
        ...(categoryId ? { categoryId } : {}),
      });
      setData((current) =>
        current
          ? {
              ...current,
              topics: [...current.topics, ...page.topics],
              nextBefore: page.nextBefore,
            }
          : current,
      );
    } catch {
      // The footer goes quiet; scrolling again asks again.
    } finally {
      setLoadingMore(false);
    }
  }

  const categories = data?.categories ?? [];

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      data={data?.topics ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={readable}>
          <TopicRow
            topic={item}
            color={
              categories.find((category) => category.id === item.categoryId)
                ?.color ?? null
            }
          />
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View style={readable}>
          <RowDivider />
        </View>
      )}
      ListHeaderComponent={
        <View style={readable} className="gap-item pb-stack">
          <View className="flex-row items-center gap-item">
            <Text className="flex-1 font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
              Conversas entre os líderes
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/novo-topico")}
              className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-brand px-inset active:opacity-80"
            >
              <SymbolView
                {...symbolProps("plus")}
                size={18}
                tintColor={colors.brandForeground}
              />
              <Text className="font-ubuntu-medium text-[15px] text-brand-foreground">
                Novo tópico
              </Text>
            </Pressable>
          </View>
          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: space.stack }}
            >
              <Chip
                label="Todos"
                active={categoryId === null}
                onPress={() => choose(null)}
              />
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  active={categoryId === category.id}
                  onPress={() => choose(category.id)}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={readable} className="gap-item">
          {data ? (
            <>
              <EmptyNote>
                As conversas entre os líderes aparecem aqui.
              </EmptyNote>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/novo-topico")}
                className="min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
              >
                <Text className="font-ubuntu-medium text-[17px] text-primary">
                  Criar o primeiro tópico
                </Text>
              </Pressable>
            </>
          ) : error ? (
            <LoadFailed
              error={error}
              what="o Fórum"
              onRetry={() => void load()}
            />
          ) : (
            <ListSkeleton label="Carregando o Fórum" />
          )}
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator
            color={colors.primary}
            style={{ margin: space.inset }}
          />
        ) : undefined
      }
      onEndReached={() => void more()}
      onEndReachedThreshold={0.4}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.primary}
        />
      }
      contentContainerStyle={{
        paddingHorizontal: space.margin,
        paddingTop: space.inset,
        paddingBottom: insets.bottom + space.group,
      }}
    />
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={`min-h-[44px] justify-center rounded-full px-inset active:opacity-70 ${active ? "bg-brand" : "bg-secondary"}`}
    >
      <Text
        className={`font-ubuntu-medium text-[15px] ${active ? "text-brand-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function TopicRow({ topic, color }: { topic: Topic; color: string | null }) {
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${topic.title}, de ${topic.author.name}, ${topic.replyCount} respostas`}
      onPress={() =>
        router.push({ pathname: "/topico/[id]", params: { id: topic.id } })
      }
      className="min-h-[64px] flex-row gap-item py-item active:opacity-70"
    >
      <Avatar name={topic.author.name} url={topic.author.avatarUrl} size={40} />
      <View className="flex-1">
        <View className="flex-row items-center gap-stack">
          {topic.isPinned ? (
            <SymbolView
              {...symbolProps("pin.fill")}
              size={14}
              tintColor={colors.primary}
            />
          ) : null}
          {color ? (
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: color,
              }}
            />
          ) : null}
          <Text
            numberOfLines={1}
            className="flex-1 font-ubuntu text-[13px] text-muted-foreground"
          >
            {topic.author.name} · {timeAgo(topic.createdAt)}
          </Text>
        </View>
        <Text
          numberOfLines={2}
          className="mt-inline font-ubuntu-medium text-[17px] leading-[22px] text-foreground"
        >
          {topic.title}
        </Text>
        <Text
          numberOfLines={2}
          className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground"
        >
          {topic.excerpt}
        </Text>
        <Text className="mt-inline font-ubuntu text-[13px] text-muted-foreground">
          {topic.replyCount === 1
            ? "1 resposta"
            : `${topic.replyCount} respostas`}
        </Text>
      </View>
    </Pressable>
  );
}
