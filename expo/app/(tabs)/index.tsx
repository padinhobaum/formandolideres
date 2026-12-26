import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/app/Avatar";
import { Lider, type LiderEstado } from "@/components/app/Lider";
import { BannerCarousel } from "@/components/app/BannerCarousel";
import { TabScene } from "@/components/app/TabScene";
import { NoticeRow, RowDivider } from "@/components/app/NoticeRow";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { answer } from "@/lib/answer";
import { getHome, getMe } from "@/lib/api.gen";
import { dayLabel } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { unseenResults } from "@/lib/results";
import { sampleHome, sampleMe } from "@/lib/sample-data";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

/**
 * Room for iPhone's tab bar above the home indicator. This screen places its own content on iPhone (see the tabs
 * layout), and nothing in the app reports the bar's height.
 */
const IOS_TAB_BAR = 56;

/** Width over height of the line art beside the welcome. */
const LINES_RATIO = 640 / 601;

/** Where the app remembers which released results a leader was already told about. */
const seenResultsKey = (userId: string) => `results-seen:${userId}`;

export default function HomeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const pad = useTabInsets();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [onBlue, setOnBlue] = useState(true);
  const [blueHeight, setBlueHeight] = useState(160);
  const shade = useSharedValue(0);
  useEffect(() => {
    shade.value = withTiming(onBlue ? 0 : 1, { duration: 220 });
  }, [onBlue, shade]);
  const shadeStyle = useAnimatedStyle(() => ({ opacity: shade.value }));
  const { data, error, load, refreshing, refresh } = useLoad(async () => {
    const [me, home] = await Promise.all([getMe(), getHome()]);
    return { me: answer(me), home: answer(home) };
  }, () => ({ me: sampleMe(), home: sampleHome() }));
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
    <TabScene name="index">
      <View className="flex-1 bg-background">
        {focused ? <StatusBar style="light" /> : null}
        {/* Blue behind the page, seen only above the header when the page is pulled down. */}
        <View
          pointerEvents="none"
          className="bg-brand"
          style={{ position: "absolute", top: 0, left: 0, right: 0, height: "45%" }}
        />
        <ScrollView
          style={{ flex: 1 }}
          // The page starts at the very top of the screen on every platform; the header below makes room for the
          // status bar itself, so its top never depends on the system moving the page.
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          contentContainerStyle={{ flexGrow: 1 }}
          scrollEventThrottle={32}
          onScroll={(event) => {
            // The blue block still covers the top of the page; past it, the blue shade takes over.
            const next =
              event.nativeEvent.contentOffset.y < blueHeight - insets.top - 24;
            if (next !== onBlue) setOnBlue(next);
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={
                Platform.OS === "ios" ? colors.brandForeground : colors.primary
              }
            />
          }
        >
          {/* One blue block, scrolling with the page: the logo and the photo, then the welcome. It starts under the
              status bar and pads its own content below it. */}
          <View
            className="overflow-hidden bg-brand px-margin pb-group"
            onLayout={(event) => setBlueHeight(event.nativeEvent.layout.height)}
            style={{ paddingTop: insets.top + space.item }}
          >
            <Image
              source={require("../../assets/welcome-lines.png")}
              contentFit="contain"
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{
                position: "absolute",
                right: 0,
                bottom: 0,
                height: 128,
                aspectRatio: LINES_RATIO,
                opacity: 0.55,
              }}
            />
            <View style={readable} className="mb-[24px] flex-row items-center">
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
            <View style={readable}>
              {me ? (
                <>
                  <Text
                    accessibilityRole="header"
                    className="font-ubuntu-bold text-[28px] leading-[34px] text-brand-foreground"
                  >
                    Olá, {me.fullName.trim().split(/\s+/)[0]}
                  </Text>
                  <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-brand-foreground/80">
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
                  <View className="h-[30px] w-[180px] rounded-control bg-white/20" />
                  <View className="h-[16px] w-[130px] rounded-control bg-white/20" />
                </View>
              )}
            </View>
          </View>

          <View
            className="flex-1 bg-background px-margin"
            style={{
              paddingBottom:
                Platform.OS === "ios"
                  ? insets.bottom + IOS_TAB_BAR + space.group
                  : pad.paddingBottom,
            }}
          >
            <View style={readable}>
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
                        O Clima de Turma desta semana ainda espera a sua
                        resposta.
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
                    className="mt-group min-h-[72px] flex-row items-center gap-item rounded-card bg-primary/15 px-inset py-item active:opacity-70"
                  >
                    <LiderEmCena />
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
                    <View className="mt-group">
                      <BannerCarousel banners={banners} active={focused} />
                    </View>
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
          </View>
        </ScrollView>

        {/* Once the blue block has scrolled away, a blue shade keeps the top of the page and the status bar readable. */}
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", top: 0, left: 0, right: 0 },
            shadeStyle,
          ]}
        >
          <LinearGradient
            colors={[colors.brand, `${colors.brand}99`, `${colors.brand}00`]}
            locations={[0, 0.4, 1]}
            style={{ height: insets.top + 72 }}
          />
        </Animated.View>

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
    </TabScene>
  );
}

// The mascot on the LíderAI button never stands still: it goes through its moods in a loop.
const CENA: { estado: LiderEstado; ms: number }[] = [
  { estado: "parado", ms: 4200 },
  { estado: "ouvindo", ms: 1800 },
  { estado: "pensando", ms: 2600 },
  { estado: "respondendo", ms: 2400 },
  { estado: "comemorando", ms: 1600 },
];

function LiderEmCena() {
  const [passo, setPasso] = useState(0);
  const atual = CENA[passo % CENA.length]!;
  useEffect(() => {
    const timer = setTimeout(() => setPasso((p) => (p + 1) % CENA.length), atual.ms);
    return () => clearTimeout(timer);
  }, [atual]);
  return <Lider estado={atual.estado} tamanho={56} />;
}
