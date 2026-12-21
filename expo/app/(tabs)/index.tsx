import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";

import { Avatar } from "@/components/app/Avatar";
import { NoticeRow, RowDivider } from "@/components/app/NoticeRow";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { getHome, getMe } from "@/lib/api.gen";
import { dayLabel } from "@/lib/dates";
import { readable } from "@/lib/layout";
import { openInApp } from "@/lib/open";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

export default function HomeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const pad = useTabInsets();
  const { data, error, load, refreshing, refresh } = useLoad(async () => {
    const [me, home] = await Promise.all([getMe(), getHome()]);
    return { me, home };
  });
  const me = data?.me;
  const home = data?.home;
  const banners = home?.banners.filter((banner) => !banner.isVideo) ?? [];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: space.margin, ...pad }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />}
    >
      <View style={readable}>
        <View className="flex-row items-center gap-item">
          <View className="flex-1">
            {me ? (
              <>
                <Text accessibilityRole="header" className="font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
                  Olá, {me.fullName.trim().split(/\s+/)[0]}
                </Text>
                <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                  {me.isAdmin ? "Coordenação" : me.className ? `Líder da sala ${me.className}` : "Líder de Sala"}
                  {home?.xp ? ` · Nível ${home.xp.level}, ${home.xp.total} XP` : ""}
                </Text>
              </>
            ) : (
              <View className="gap-stack">
                <View className="h-[30px] w-[180px] rounded-control bg-muted" />
                <View className="h-[16px] w-[130px] rounded-control bg-muted" />
              </View>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir meu perfil"
            onPress={() => router.push("/perfil")}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-70"
          >
            <Avatar name={me?.fullName ?? ""} url={me?.avatarUrl ?? null} size={40} />
          </Pressable>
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
                  {...symbolProps("dot.radiowaves.left.and.right", { android: "sensors" })}
                  size={22}
                  tintColor={colors.destructiveForeground}
                />
                <Text numberOfLines={2} className="flex-1 font-ubuntu-medium text-[17px] text-destructive-foreground">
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
                  <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Responder agora</Text>
                </Pressable>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/lider-ai")}
              className="mt-group min-h-[56px] flex-row items-center gap-item rounded-card bg-primary/15 px-inset py-item active:opacity-70"
            >
              <SymbolView {...symbolProps("sparkles")} size={24} tintColor={colors.primary} />
              <View className="flex-1">
                <Text className="font-ubuntu-medium text-[17px] text-primary">Pergunte à LíderAI</Text>
                <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
                  Dicas de liderança para o dia a dia da sala
                </Text>
              </View>
              <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.primary} />
            </Pressable>

            {banners.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mt-group"
                contentContainerStyle={{ gap: space.item }}
              >
                {banners.map((banner) => {
                  const url = banner.buttonUrl;
                  return (
                    <Pressable
                      key={banner.id}
                      accessibilityRole={url ? "button" : "image"}
                      accessibilityLabel={banner.title ?? "Destaque"}
                      disabled={!url}
                      onPress={() => {
                        if (url) void openInApp(url);
                      }}
                      className="active:opacity-80"
                    >
                      <Image
                        source={{ uri: banner.mediaUrl }}
                        contentFit="cover"
                        transition={200}
                        accessibilityIgnoresInvertColors
                        style={{ width: 300, aspectRatio: 16 / 9, borderRadius: 14 }}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            <View className="mt-group flex-row items-center">
              <Text accessibilityRole="header" className="flex-1 font-ubuntu-medium text-[17px] text-foreground">
                Últimos avisos
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/mural")}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="font-ubuntu-medium text-[15px] text-primary">Ver todos</Text>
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
                <Text accessibilityRole="header" className="mb-stack mt-group font-ubuntu-medium text-[17px] text-foreground">
                  Próximos eventos
                </Text>
                {home.events.map((event, index) => (
                  <View key={event.id}>
                    {index > 0 ? <RowDivider /> : null}
                    <View className="min-h-[52px] justify-center py-stack">
                      <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">{event.title}</Text>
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
              <LoadFailed error={error} what="o Início" onRetry={() => void load()} />
            ) : (
              <ListSkeleton label="Carregando o Início" />
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
