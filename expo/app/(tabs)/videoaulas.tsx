import { TabScene } from "@/components/app/TabScene";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, RefreshControl, SectionList, View } from "react-native";

import { RowDivider } from "@/components/app/NoticeRow";
import {
  EmptyNote,
  ListSkeleton,
  LoadFailed,
  ScreenTitle,
} from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import {
  listVideoPlaylists,
  type ListVideoPlaylistsOutput,
} from "@/lib/api.gen";
import { durationLabel } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

type Lesson = ListVideoPlaylistsOutput["playlists"][number]["lessons"][number];

export default function VideoLessonsScreen() {
  const colors = useThemeColors();
  const pad = useTabInsets();
  const { data, error, load, refreshing, refresh } =
    useLoad(listVideoPlaylists);
  const sections = (data?.playlists ?? [])
    .filter((playlist) => playlist.lessons.length > 0)
    .map((playlist) => ({
      title: playlist.title,
      description: playlist.description,
      data: playlist.lessons,
    }));

  return (
    <TabScene name="videoaulas">
      <SectionList
        style={{ backgroundColor: colors.background }}
        // Set here, not left to the tab bar: iPhone then keeps the page clear of the status bar and the tab bar from the first frame.
        contentInsetAdjustmentBehavior="automatic"
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        renderItem={({ item }) => (
          <View style={readable}>
            <LessonRow lesson={item} />
          </View>
        )}
        ItemSeparatorComponent={() => (
          <View style={readable}>
            <RowDivider />
          </View>
        )}
        renderSectionHeader={({ section }) => {
          const done = section.data.filter((lesson) => lesson.completed).length;
          return (
            <View style={readable} className="pb-stack pt-group">
              <Text
                accessibilityRole="header"
                className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground"
              >
                {section.title}
              </Text>
              <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                {done} de {section.data.length}{" "}
                {section.data.length === 1
                  ? "aula concluída"
                  : "aulas concluídas"}
              </Text>
            </View>
          );
        }}
        ListHeaderComponent={
          <View style={readable}>
            <ScreenTitle>Videoaulas</ScreenTitle>
          </View>
        }
        ListEmptyComponent={
          <View style={readable} className="pt-inset">
            {data ? (
              <EmptyNote>
                As videoaulas do Formando Líderes aparecem aqui.
              </EmptyNote>
            ) : error ? (
              <LoadFailed
                error={error}
                what="as Videoaulas"
                onRetry={() => void load()}
              />
            ) : (
              <ListSkeleton label="Carregando as Videoaulas" />
            )}
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={{ paddingHorizontal: space.margin, ...pad }}
      />
    </TabScene>
  );
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
  const colors = useThemeColors();
  const duration = durationLabel(lesson.durationSeconds);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title}${lesson.completed ? ", concluída" : ""}`}
      onPress={() =>
        router.push({ pathname: "/aula/[id]", params: { id: lesson.id } })
      }
      className="min-h-[76px] flex-row items-center gap-item py-item active:opacity-70"
    >
      {lesson.thumbnailUrl ? (
        <Image
          source={{ uri: lesson.thumbnailUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={{ width: 112, aspectRatio: 16 / 9, borderRadius: 10 }}
        />
      ) : (
        <View
          className="items-center justify-center bg-secondary"
          style={{ width: 112, aspectRatio: 16 / 9, borderRadius: 10 }}
        >
          <SymbolView
            {...symbolProps("play.fill")}
            size={22}
            tintColor={colors.mutedForeground}
          />
        </View>
      )}
      <View className="flex-1">
        <Text
          numberOfLines={2}
          className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground"
        >
          {lesson.title}
        </Text>
        <Text className="mt-inline font-ubuntu text-[13px] text-muted-foreground">
          {[duration, lesson.xpReward > 0 ? `${lesson.xpReward} XP` : null]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>
      {lesson.completed ? (
        <SymbolView
          {...symbolProps("checkmark.circle.fill")}
          size={22}
          tintColor={colors.primary}
        />
      ) : null}
    </Pressable>
  );
}
