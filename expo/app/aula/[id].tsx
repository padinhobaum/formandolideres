import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { completeVideoLesson, listVideoPlaylists } from "@/lib/api.gen";
import { durationLabel } from "@/lib/dates";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { openExternal, openInApp } from "@/lib/open";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { data, setData, error, load } = useLoad(async () => {
    const { playlists } = await listVideoPlaylists();
    for (const playlist of playlists) {
      const lesson = playlist.lessons.find((item) => item.id === id);
      if (lesson) return { lesson, playlist: playlist.title };
    }
    return { lesson: null, playlist: "" };
  });
  const lesson = data?.lesson;

  async function watch() {
    if (lesson && !(await openInApp(lesson.videoUrl))) toast.show({ message: "Não foi possível abrir o vídeo agora." });
  }

  async function complete() {
    if (!lesson || saving) return;
    setSaving(true);
    try {
      const result = await completeVideoLesson({ id: lesson.id });
      setData((current) => (current?.lesson ? { ...current, lesson: { ...current.lesson, completed: true } } : current));
      success();
      toast.show({ message: result.xpEarned > 0 ? `Aula concluída: +${result.xpEarned} XP` : "Aula concluída." });
    } catch {
      toast.show({ message: "Não foi possível concluir a aula agora. Tente de novo." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
    >
      <View style={readable}>
        {lesson ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Assistir: ${lesson.title}`}
              onPress={() => void watch()}
              className="items-center justify-center overflow-hidden bg-secondary active:opacity-80"
              style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 14 }}
            >
              {lesson.thumbnailUrl ? (
                <Image
                  source={{ uri: lesson.thumbnailUrl }}
                  contentFit="cover"
                  transition={200}
                  accessibilityIgnoresInvertColors
                  style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
                />
              ) : null}
              <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-brand">
                <SymbolView {...symbolProps("play.fill")} size={30} tintColor={colors.brandForeground} />
              </View>
            </Pressable>
            <Text className="mt-inset font-ubuntu-medium text-[13px] text-primary">{data.playlist}</Text>
            <Text accessibilityRole="header" className="mt-inline font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
              {lesson.title}
            </Text>
            <Text className="mt-inline font-ubuntu text-[15px] text-muted-foreground">
              {[durationLabel(lesson.durationSeconds), lesson.xpReward > 0 ? `${lesson.xpReward} XP` : null]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            {lesson.description ? (
              <Text selectable className="mt-inset font-ubuntu text-[17px] leading-[26px] text-foreground">
                {lesson.description}
              </Text>
            ) : null}

            {lesson.completed ? (
              <View className="mt-group min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset">
                <SymbolView {...symbolProps("checkmark.circle.fill")} size={22} tintColor={colors.primary} />
                <Text className="font-ubuntu-medium text-[17px] text-foreground">Aula concluída</Text>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: saving }}
                onPress={() => void complete()}
                className="mt-group min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
              >
                {saving ? <ActivityIndicator color={colors.brandForeground} /> : null}
                <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Marcar como concluída</Text>
              </Pressable>
            )}
            {lesson.extraMaterialUrl ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  if (lesson.extraMaterialUrl) void openExternal(lesson.extraMaterialUrl);
                }}
                className="mt-item min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
              >
                <Text className="font-ubuntu-medium text-[17px] text-primary">Abrir material da aula</Text>
              </Pressable>
            ) : null}
          </>
        ) : data ? (
          <Text className="font-ubuntu text-[17px] leading-[24px] text-foreground">Esta aula não está mais disponível.</Text>
        ) : error ? (
          <LoadFailed error={error} what="a aula" onRetry={() => void load()} />
        ) : (
          <ListSkeleton label="Carregando a aula" />
        )}
      </View>
    </ScrollView>
  );
}
