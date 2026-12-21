import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/app/Avatar";
import { NoticeRow, RowDivider } from "@/components/app/NoticeRow";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { getHome, getMe, type GetHomeOutput } from "@/lib/api.gen";
import { dayLabel } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { openInApp } from "@/lib/open";
import { unseenResults } from "@/lib/results";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

type Banner = GetHomeOutput["banners"][number];

/** Where the app remembers which released results a leader was already told about. */
const seenResultsKey = (userId: string) => `results-seen:${userId}`;

export default function HomeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const pad = useTabInsets();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { data, error, load, refreshing, refresh } = useLoad(async () => {
    const [me, home] = await Promise.all([getMe(), getHome()]);
    return { me, home };
  });
  const me = data?.me;
  const home = data?.home;
  const banners = home?.banners ?? [];

  // Results released since the leader was last told: the pop-up shows once for each release.
  const userId = me?.userId;
  const released = home?.releasedResultIds;
  const releasedKey = released?.join(",");
  const [announce, setAnnounce] = useState(false);
  useEffect(() => {
    if (!userId || !released || released.length === 0) return;
    let live = true;
    AsyncStorage.getItem(seenResultsKey(userId))
      .then((stored) => {
        const seen: unknown = stored ? JSON.parse(stored) : [];
        const ids = Array.isArray(seen)
          ? seen.filter((id): id is string => typeof id === "string")
          : [];
        if (live && unseenResults(released, ids).length > 0) setAnnounce(true);
      })
      .catch(() => {
        if (live) setAnnounce(true);
      });
    return () => {
      live = false;
    };
    // The list is compared by its content, not by identity: every load returns a new array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, releasedKey]);

  function closeAnnounce(open: boolean) {
    setAnnounce(false);
    if (userId && released)
      void AsyncStorage.setItem(
        seenResultsKey(userId),
        JSON.stringify(released),
      ).catch(() => {});
    if (open) router.push("/resultados");
  }

  return (
    <View className="flex-1 bg-background">
      {focused ? <StatusBar style="light" /> : null}
      <View
        className="bg-brand px-margin pb-item"
        style={{ paddingTop: insets.top + space.item }}
      >
        <View style={readable} className="flex-row items-center">
          <View className="flex-1">
            <Image
              source={require("../../assets/logo-white.png")}
              contentFit="contain"
              accessibilityLabel="Formando Líderes"
              style={{ width: 132, aspectRatio: 1920 / 592 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir meu perfil"
            onPress={() => router.push("/perfil")}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-70"
          >
            <Avatar
              name={me?.fullName ?? ""}
              url={me?.avatarUrl ?? null}
              size={36}
            />
          </Pressable>
        </View>
      </View>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: pad.paddingBottom,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={readable}>
          <View className="flex-row items-center gap-item">
            <View className="flex-1">
              {me ? (
                <>
                  <Text
                    accessibilityRole="header"
                    className="font-ubuntu-bold text-[28px] leading-[34px] text-foreground"
                  >
                    Olá, {me.fullName.trim().split(/\s+/)[0]}
                  </Text>
                  <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                    {me.isAdmin
                      ? "Coordenação"
                      : me.className
                        ? `Líder da sala ${me.className}`
                        : "Líder de Sala"}
                    {home?.xp
                      ? ` · Nível ${home.xp.level}, ${home.xp.total} XP`
                      : ""}
                  </Text>
                </>
              ) : (
                <View className="gap-stack">
                  <View className="h-[30px] w-[180px] rounded-control bg-muted" />
                  <View className="h-[16px] w-[130px] rounded-control bg-muted" />
                </View>
              )}
            </View>
          </View>

          {home ? (
            <>
              {home.liveTitle ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/ao-vivo")}
                  className="mt-group min-h-[52px] flex-row items-center gap-item rounded-card bg-destructive px-inset py-item active:opacity-80"
                >
                  <SymbolView
                    {...symbolProps("dot.radiowaves.left.and.right", {
                      android: "sensors",
                    })}
                    size={22}
                    tintColor={colors.destructiveForeground}
                  />
                  <Text
                    numberOfLines={2}
                    className="flex-1 font-ubuntu-medium text-[17px] text-destructive-foreground"
                  >
                    Ao vivo agora: {home.liveTitle}
                  </Text>
                </Pressable>
              ) : null}

              {home.climatePending ? (
                <View className="mt-group rounded-card bg-card p-inset">
                  <Text className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
                    Como está o clima da sua sala nesta semana?
                  </Text>
                  <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                    O Clima de Turma desta semana ainda espera a sua resposta.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/clima")}
                    className="mt-item min-h-[48px] items-center justify-center rounded-control bg-brand px-inset active:opacity-80"
                  >
                    <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">
                      Responder agora
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/lider-ai")}
                className="mt-group min-h-[56px] flex-row items-center gap-item rounded-card bg-primary/15 px-inset py-item active:opacity-70"
              >
                <SymbolView
                  {...symbolProps("sparkles")}
                  size={24}
                  tintColor={colors.primary}
                />
                <View className="flex-1">
                  <Text className="font-ubuntu-medium text-[17px] text-primary">
                    Pergunte à LíderAI
                  </Text>
                  <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
                    Dicas de liderança para o dia a dia da sala
                  </Text>
                </View>
                <SymbolView
                  {...symbolProps("chevron.right")}
                  size={16}
                  tintColor={colors.primary}
                />
              </Pressable>

              {banners.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="mt-group"
                  contentContainerStyle={{ gap: space.item }}
                >
                  {banners.map((banner) => (
                    <BannerCard key={banner.id} banner={banner} />
                  ))}
                </ScrollView>
              ) : null}

              <View className="mt-group flex-row items-center">
                <Text
                  accessibilityRole="header"
                  className="flex-1 font-ubuntu-medium text-[17px] text-foreground"
                >
                  Últimos avisos
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/mural")}
                  className="min-h-[44px] justify-center active:opacity-60"
                >
                  <Text className="font-ubuntu-medium text-[15px] text-primary">
                    Ver todos
                  </Text>
                </Pressable>
              </View>
              {home.notices.length === 0 ? (
                <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                  Os avisos da coordenação aparecem aqui.
                </Text>
              ) : (
                home.notices.map((notice, index) => (
                  <View key={notice.id}>
                    {index > 0 ? <RowDivider /> : null}
                    <NoticeRow notice={notice} />
                  </View>
                ))
              )}

              {home.events.length > 0 ? (
                <>
                  <Text
                    accessibilityRole="header"
                    className="mb-stack mt-group font-ubuntu-medium text-[17px] text-foreground"
                  >
                    Próximos eventos
                  </Text>
                  {home.events.map((event, index) => (
                    <View key={event.id}>
                      {index > 0 ? <RowDivider /> : null}
                      <View className="min-h-[52px] justify-center py-stack">
                        <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">
                          {event.title}
                        </Text>
                        <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                          {dayLabel(event.date)}
                          {event.time ? ` às ${event.time}` : ""}
                        </Text>
                      </View>
                    </View>
                  ))}
                </>
              ) : null}
            </>
          ) : (
            <View className="mt-group">
              {error ? (
                <LoadFailed
                  error={error}
                  what="o Início"
                  onRetry={() => void load()}
                />
              ) : (
                <ListSkeleton label="Carregando o Início" />
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={announce}
        transparent
        animationType="fade"
        onRequestClose={() => closeAnnounce(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-margin">
          <View
            accessibilityViewIsModal
            className="w-full max-w-[360px] items-center rounded-card bg-card p-group"
          >
            <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-brand">
              <SymbolView
                {...symbolProps("chart.bar.fill", { android: "bar_chart" })}
                size={26}
                tintColor={colors.brandForeground}
              />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-inset text-center font-ubuntu-bold text-[22px] leading-[28px] text-foreground"
            >
              Seus resultados já estão disponíveis!
            </Text>
            <Text className="mt-stack text-center font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
              Confira a avaliação dos alunos sobre a sua liderança.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => closeAnnounce(true)}
              className="mt-group min-h-[48px] w-full items-center justify-center rounded-control bg-brand px-inset active:opacity-80"
            >
              <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">
                Ver resultados
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => closeAnnounce(false)}
              className="mt-stack min-h-[44px] w-full items-center justify-center active:opacity-60"
            >
              <Text className="font-ubuntu-medium text-[15px] text-primary">
                Agora não
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** One Home highlight, as on the website: the image under a wash of the banner's color, with its title and button. */
function BannerCard({ banner }: { banner: Banner }) {
  const color = banner.highlightColor;
  const url = banner.buttonText ? banner.buttonUrl : null;
  return (
    <View
      accessibilityLabel={banner.title ?? "Destaque"}
      style={{
        width: 300,
        aspectRatio: 16 / 9,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: color,
      }}
    >
      {banner.isVideo ? null : (
        <Image
          source={{ uri: banner.mediaUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={[`${color}cc`, `${color}55`, `${color}00`]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View className="flex-1 items-start justify-end gap-stack p-inset">
        {banner.category ? (
          <View
            className="rounded-full px-item py-inline"
            style={{ backgroundColor: color }}
          >
            <Text className="font-ubuntu-bold text-[11px] uppercase tracking-wider text-white">
              {banner.category}
            </Text>
          </View>
        ) : null}
        {banner.title ? (
          <Text
            numberOfLines={2}
            className="font-ubuntu-bold text-[20px] leading-[25px] text-white"
          >
            {banner.title}
          </Text>
        ) : null}
        {url ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={banner.buttonText ?? undefined}
            onPress={() => void openInApp(url)}
            className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-white px-inset active:opacity-80"
          >
            <Text className="font-ubuntu-medium text-[15px]" style={{ color }}>
              {banner.buttonText}
            </Text>
            <SymbolView
              {...symbolProps("arrow.up.right", { android: "open_in_new" })}
              size={14}
              tintColor={color}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
